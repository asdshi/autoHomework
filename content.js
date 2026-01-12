// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('[chaoxing-helper] received message', request.action);
    if (request.action === 'fillAnswers') {
        fillAnswers(request.data).then(result => {
            sendResponse(result);
        }).catch(error => {
            sendResponse({ success: false, error: error.message });
        });
        return true; // 保持消息通道开启
    }

    if (request.action === 'extractQuestions') {
        extractQuestions().then(result => {
            sendResponse(result);
        }).catch(error => {
            sendResponse({ success: false, error: error.message });
        });
        return true;
    }
});

// 提取题目
async function extractQuestions() {
    try {
        const questions = [];
        const seen = new Set();

        const normalizeTitle = (t) => {
            return (t || '')
                .replace(/^[\s\u00a0]+|[\s\u00a0]+$/g, '') // trim regular/nbsp
                .replace(/\s+/g, ' ') // collapse whitespace
                .replace(/^\d+\.\s*(\(.*?\))?\s*/, ''); // strip leading numbers
        };

        const getLabelText = (input) => {
            if (!input) return '';
            let label = input.closest('label');
            if (!label && input.id) {
                label = input.ownerDocument.querySelector(`label[for="${input.id}"]`);
            }
            if (label) return label.innerText || label.textContent || '';
            const sib = input.nextElementSibling;
            if (sib) {
                const t = sib.innerText || sib.textContent || '';
                if (t.trim()) return t;
            }
            return (input.parentElement?.innerText || '').trim();
        };

        const extractOptions = (container) => {
            const normalizeText = (node) => (node?.innerText || node?.textContent || '').replace(/\s+/g, ' ').trim();

            // 优先查找ARIA role选项（超星新版界面）
            const ariaOptions = Array.from(container.querySelectorAll('[role="radio"], [role="checkbox"]'));
            const options = [];
            const seenLabel = new Set();

            if (ariaOptions.length > 0) {
                // 新版ARIA结构：选项字母在span[data]，内容在.answer_p
                ariaOptions.forEach((opt, idx) => {
                    const span = opt.querySelector('span[data]');
                    const contentDiv = opt.querySelector('.answer_p, .fl.answer_p');

                    if (span && contentDiv) {
                        const dataValue = span.getAttribute('data');
                        const spanText = span.textContent.trim(); // A, B, C...
                        const text = normalizeText(contentDiv);

                        // 判断题特殊处理：data="true"/"false" 映射到 A/B
                        let label = spanText; // 默认使用显示的字母（A/B/C...）

                        // 检查是否是判断题（data=true/false）
                        if (dataValue === 'true' || dataValue === 'false') {
                            // 保持使用显示的字母A/B，但记录这是判断题
                            label = spanText;
                        } else if (dataValue) {
                            // 普通选择题，data通常等于显示字母
                            label = dataValue.toUpperCase();
                        }

                        if (label && !seenLabel.has(label)) {
                            seenLabel.add(label);
                            options.push({ label: label.toUpperCase(), text });
                        }
                    }
                });

                // 判断题型
                const hasCheckbox = ariaOptions.some(o => o.getAttribute('role') === 'checkbox');
                const hasRadio = ariaOptions.some(o => o.getAttribute('role') === 'radio');
                const qtype = ariaOptions[0]?.getAttribute('qtype');

                let kind = null;
                if (qtype === '3') {
                    kind = '判断题';
                } else if (hasCheckbox && !hasRadio) {
                    kind = '多选题';
                } else if (hasRadio && !hasCheckbox) {
                    kind = '单选题';
                } else if (hasCheckbox && hasRadio) {
                    kind = '选择题';
                }
            }

            // 回退：旧版input结构
            const inputs = Array.from(container.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
            const pushOption = (raw, idx) => {
                const safe = (raw || '').trim();
                if (!safe) return;
                const labelMatch = safe.match(/^[A-Z]/i);
                const label = (labelMatch ? labelMatch[0] : String.fromCharCode(65 + idx)).toUpperCase();
                if (seenLabel.has(label)) return;
                seenLabel.add(label);
                const text = safe.replace(/^[A-Z][\.\s、，）)]*\s*/i, '').trim() || safe;
                options.push({ label, text });
            };

            inputs.forEach((inp, idx) => {
                const raw = getLabelText(inp) || inp.value || inp.getAttribute('value') || '';
                pushOption(raw, idx);
            });

            // 回退：无 inputs 或 label 为空时，尝试 li/label/option 容器
            if (!inputs.length || options.length === 0) {
                const listNodes = Array.from(container.querySelectorAll('li, .option, .choice, .clearfix, .Zy_ulTop li, .examLi, label'));
                listNodes.forEach((node, idx) => {
                    const raw = normalizeText(node);
                    const hasOptionLike = /^[A-Z][\.\s、，）)]/.test(raw) || raw.length <= 6;
                    if (hasOptionLike || idx < 6) {
                        pushOption(raw, idx);
                    }
                });
            }

            let kind = null;
            if (inputs.length) {
                kind = '单选题';
                const hasRadio = inputs.some(i => i.type === 'radio');
                const hasCheckbox = inputs.some(i => i.type === 'checkbox');
                if (hasCheckbox && !hasRadio) kind = '多选题';
                if (hasCheckbox && hasRadio) kind = '选择题';
            } else if (options.length) {
                const textAll = normalizeText(container).toLowerCase();
                if (textAll.includes('多选')) kind = '多选题';
                else if (textAll.includes('单选')) kind = '单选题';
                else kind = '选择题';
            }

            return { options, kind };
        };

        const pushQuestion = (rawTitle, typeGuess, options) => {
            const title = normalizeTitle(rawTitle);
            if (!title) return;
            const key = title.toLowerCase();
            if (seen.has(key)) return; // de-duplicate identical titles
            seen.add(key);
            const q = {
                questionNumber: questions.length + 1,
                question: title,
                type: typeGuess || '未知'
            };
            if (options && options.length) {
                q.options = options;
            }
            questions.push(q);
        };

        // 查找所有题目容器
        const questionDivs = document.querySelectorAll('.questionLi, .TiMu, [class*="question"]');
        console.log('[chaoxing-helper] questionDivs count', questionDivs.length);

        if (questionDivs.length === 0) {
            // 尝试其他选择器
            const altDivs = document.querySelectorAll('.Zy_TItle, .ZyItem');
            console.log('[chaoxing-helper] altDivs count', altDivs.length);
            if (altDivs.length > 0) {
                altDivs.forEach((div) => {
                    const titleElem = div.querySelector('h3, .mark_name, .timu_title');
                    if (titleElem) {
                        const { options, kind } = extractOptions(div);
                        pushQuestion(titleElem.textContent, kind || '简答题', options);
                    }
                });
            }
        } else {
            questionDivs.forEach((div) => {
                const titleElem = div.querySelector('h3, .mark_name, .timu_title');
                if (titleElem) {
                    const rawTitle = titleElem.textContent;

                    // 题型识别
                    let type = '未知';
                    const { options, kind } = extractOptions(div);
                    if (kind) type = kind;
                    else if (rawTitle.includes('简答题')) type = '简答题';
                    else if (rawTitle.includes('选择题')) type = '选择题';
                    else if (rawTitle.includes('填空题')) type = '填空题';
                    else if (rawTitle.includes('判断题')) type = '判断题';

                    pushQuestion(rawTitle, type, options);
                }
            });
        }

        console.log('[chaoxing-helper] extracted questions', questions);

        return {
            success: true,
            questions: questions
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// 填充答案
async function fillAnswers(data) {
    try {
        let filledCount = 0;

        console.log('[chaoxing-helper] fillAnswers start answers', data?.answers?.length || 0);

        for (const item of data.answers) {
            const questionNumber = item.questionNumber;
            const answer = item.answer;
            console.log('[chaoxing-helper] filling q', questionNumber, 'ans len', (answer || '').length);

            // 查找对应题号的输入框
            // 超星系统可能使用iframe，需要特殊处理
            const iframes = document.querySelectorAll('iframe');
            let found = false;

            // 先在主文档中查找
            found = await fillInDocument(document, questionNumber, answer);

            // 如果主文档没找到，在iframe中查找
            if (!found) {
                for (const iframe of iframes) {
                    try {
                        console.log('[chaoxing-helper] probing iframe', iframe.src || iframe.id || 'inline');
                        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
                        found = await fillInDocument(iframeDoc, questionNumber, answer);
                        if (found) break;
                    } catch (e) {
                        console.warn('[chaoxing-helper] iframe access blocked', e?.message);
                        // iframe跨域无法访问，跳过
                        continue;
                    }
                }
            }

            if (found) {
                filledCount++;
                // 添加延迟，模拟人工输入
                await sleep(300);
            }
        }

        return {
            success: true,
            filledCount: filledCount
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// 在指定文档中填充答案
async function fillInDocument(doc, questionNumber, answer) {
    if (!doc) return false;
    console.log('[chaoxing-helper] fillInDocument q', questionNumber, 'ans', answer);

    // 拆分多空答案（支持逗号、分号、换行符等分隔符）
    const splitAnswerParts = (ans) => {
        if (!ans) return [];
        const str = String(ans).trim();
        
        // 检测常见分隔符：逗号、分号、换行符、顿号、斜杠
        if (/[,，;；、/\\\n\r]/.test(str)) {
            return str
                .split(/[,，;；、/\\\n\r]+/)
                .map(s => s.trim())
                .filter(Boolean);
        }
        
        // 没有分隔符，返回整个答案作为单个部分
        return [str];
    };

    const normalizeLetters = (ans) => {
        if (!ans) return [];
        const cleaned = String(ans).trim().toUpperCase();
        if (!/^[A-Z](?:[\s,，、/\\|;]*[A-Z])*$/i.test(cleaned)) return [];
        return cleaned
            .split(/[\s,，、/\\|;]+/)
            .map(s => s.trim())
            .filter(Boolean);
    };

    // 新逻辑：处理超星ARIA虚拟选项（role="radio/checkbox"）
    const selectARIAChoices = async (targetDoc, letters) => {
        // 查找所有题目容器
        const allQuestions = Array.from(targetDoc.querySelectorAll('.questionLi, [class*="TiMu"]'));
        if (!allQuestions.length) return false;

        // 找到对应题号的容器（通过序号或ID）
        let targetQuestion = null;
        for (const q of allQuestions) {
            const h3 = q.querySelector('h3');
            if (h3) {
                const text = h3.textContent || '';
                // 匹配 "1." 或 "题目 1." 等格式
                const match = text.match(/^\s*(?:题目\s*)?(\d+)\s*\./);
                if (match && parseInt(match[1]) === questionNumber) {
                    targetQuestion = q;
                    break;
                }
            }
        }

        // 回退：按索引查找
        if (!targetQuestion && allQuestions[questionNumber - 1]) {
            targetQuestion = allQuestions[questionNumber - 1];
        }

        if (!targetQuestion) {
            console.warn('[chaoxing-helper] question container not found for q', questionNumber);
            return false;
        }

        // 在题目容器内查找ARIA选项
        const options = Array.from(targetQuestion.querySelectorAll('[role="radio"], [role="checkbox"]'));
        if (!options.length) {
            console.warn('[chaoxing-helper] no ARIA options in question', questionNumber);
            return false;
        }

        let changed = false;
        for (const letter of letters) {
            // 选项字母在span[data]中
            // 判断题特殊处理：data属性可能是"true"/"false"而不是"A"/"B"
            const targetOption = options.find(opt => {
                const span = opt.querySelector('span[data]');
                if (!span) return false;

                const dataValue = span.getAttribute('data');
                // 直接匹配字母
                if (dataValue === letter) return true;

                // 判断题映射：A→true, B→false
                if (letter === 'A' && dataValue === 'true') return true;
                if (letter === 'B' && dataValue === 'false') return true;

                return false;
            });

            if (targetOption) {
                // 检查是否已选中（通过class或aria-checked）
                const classList = targetOption.className || '';
                const isChecked = classList.includes('answerBg_r') ||
                    classList.includes('answerBg_s') ||
                    targetOption.getAttribute('aria-checked') === 'true';

                if (!isChecked) {
                    console.log('[chaoxing-helper] clicking option', letter, 'for q', questionNumber);
                    targetOption.click();
                    await sleep(100); // 等待状态更新
                }
                changed = true;
            } else {
                console.warn('[chaoxing-helper] option', letter, 'not found in q', questionNumber);
            }
        }

        return changed;
    };

    const setValue = (el) => {
        if (!el) return false;
        if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
            el.value = answer;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        }
        if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
            el.focus();
            // 简答题常用富文本，写入HTML并触发事件
            el.innerHTML = (answer || '').replace(/\n/g, '<br>');
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('blur', { bubbles: true }));
            return true;
        }
        return false;
    };

    const isVisible = (el) => {
        if (!el) return false;
        const style = el.ownerDocument.defaultView.getComputedStyle(el);
        const sizeOk = el.offsetWidth > 0 && el.offsetHeight > 0;
        return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && sizeOk;
    };

    // 1. 先尝试ARIA选择题（单选/多选/判断）
    const letters = normalizeLetters(answer);
    if (letters.length) {
        const pickOk = await selectARIAChoices(doc, letters);
        if (pickOk) return true;
    }

    // 2. 判断题特殊处理（"正确"/"错误" → A/B）
    if (answer === '正确' || answer === '对') {
        return await selectARIAChoices(doc, ['A']);
    }
    if (answer === '错误' || answer === '错') {
        return await selectARIAChoices(doc, ['B']);
    }

    // 3. 填空题/简答题：查找iframe或富文本
    const allQuestions = Array.from(doc.querySelectorAll('.questionLi, [class*="TiMu"]'));
    let targetQuestion = null;

    for (const q of allQuestions) {
        const h3 = q.querySelector('h3');
        if (h3) {
            const text = h3.textContent || '';
            const match = text.match(/^\s*(?:题目\s*)?(\d+)\s*\./);
            if (match && parseInt(match[1]) === questionNumber) {
                targetQuestion = q;
                break;
            }
        }
    }

    if (!targetQuestion && allQuestions[questionNumber - 1]) {
        targetQuestion = allQuestions[questionNumber - 1];
    }

    if (targetQuestion) {
        // 在题目容器内查找iframe（UEditor）
        const iframes = Array.from(targetQuestion.querySelectorAll('iframe'));
        
        // 检测是否为多空填空题：尝试拆分答案
        const answerParts = splitAnswerParts(answer);
        
        if (iframes.length > 1 && answerParts.length > 1) {
            // 多空填空题：将答案拆分后依次填入各个iframe
            console.log(`[chaoxing-helper] multi-blank question detected: ${iframes.length} blanks, ${answerParts.length} answers`);
            
            let filledCount = 0;
            for (let i = 0; i < Math.min(iframes.length, answerParts.length); i++) {
                const iframe = iframes[i];
                const partAnswer = answerParts[i].trim();
                
                if (!partAnswer) continue;
                
                try {
                    const frame = iframe.contentDocument || iframe.contentWindow?.document;
                    if (frame) {
                        const body = frame.body;
                        if (body && body.getAttribute('contenteditable') === 'true') {
                            console.log(`[chaoxing-helper] filling blank ${i + 1} with: ${partAnswer}`);
                            body.innerHTML = partAnswer;
                            filledCount++;
                        }
                    }
                } catch (e) {
                    console.warn(`[chaoxing-helper] iframe ${i} access error`, e?.message);
                }
            }
            
            if (filledCount > 0) return true;
        } else {
            // 单空填空题：使用原逻辑
            for (const iframe of iframes) {
                try {
                    const frame = iframe.contentDocument || iframe.contentWindow?.document;
                    if (frame) {
                        const body = frame.body;
                        if (body && body.getAttribute('contenteditable') === 'true') {
                            console.log('[chaoxing-helper] filling single iframe body for q', questionNumber);
                            if (setValue(body)) return true;
                        }
                    }
                } catch (e) {
                    console.warn('[chaoxing-helper] iframe access error', e?.message);
                }
            }
        }

        // 查找textarea或contenteditable
        const textareas = targetQuestion.querySelectorAll('textarea, [contenteditable="true"]');
        for (const ta of textareas) {
            if (isVisible(ta)) {
                console.log('[chaoxing-helper] filling textarea for q', questionNumber);
                if (setValue(ta)) return true;
            }
        }
    }

    // 4. 通用回退：按题号索引查找所有iframe
    const allIframes = Array.from(doc.querySelectorAll('iframe'));
    if (allIframes.length >= questionNumber) {
        const targetIframe = allIframes[questionNumber - 1];
        try {
            const frame = targetIframe.contentDocument || targetIframe.contentWindow?.document;
            if (frame && frame.body) {
                console.log('[chaoxing-helper] fallback: filling iframe', questionNumber - 1);
                if (setValue(frame.body)) return true;
            }
        } catch (e) {
            console.warn('[chaoxing-helper] fallback iframe error', e?.message);
        }
    }

    return false;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
