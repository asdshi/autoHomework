document.getElementById('fillBtn').addEventListener('click', async () => {
    const jsonInput = document.getElementById('jsonInput').value.trim();
    const statusDiv = document.getElementById('status');

    if (!jsonInput) {
        showStatus('请先粘贴JSON答案！', 'error');
        return;
    }

    try {
        const data = JSON.parse(jsonInput);

        if (!data.answers || !Array.isArray(data.answers)) {
            showStatus('JSON格式错误：缺少answers数组', 'error');
            return;
        }

        // 获取当前标签页
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        // 向content script发送填充命令
        chrome.tabs.sendMessage(tab.id, {
            action: 'fillAnswers',
            data: data
        }, (response) => {
            if (chrome.runtime.lastError) {
                showStatus('错误：' + chrome.runtime.lastError.message, 'error');
                return;
            }

            if (response && response.success) {
                showStatus(`成功填充 ${response.filledCount} 道题！`, 'success');
            } else {
                showStatus('填充失败：' + (response?.error || '未知错误'), 'error');
            }
        });

    } catch (error) {
        showStatus('JSON解析错误：' + error.message, 'error');
    }
});

document.getElementById('extractBtn').addEventListener('click', async () => {
    const statusDiv = document.getElementById('status');

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        chrome.tabs.sendMessage(tab.id, {
            action: 'extractQuestions'
        }, (response) => {
            if (chrome.runtime.lastError) {
                showStatus('错误：' + chrome.runtime.lastError.message, 'error');
                return;
            }

            if (response && response.success) {
                // 将提取的题目与Prompt拼接后复制到剪贴板
                const questionsText = JSON.stringify(response.questions, null, 2);
                const promptText = [
                    've2.1.0----你是一个机器学习与深度学习课程的学术助手。请为以下题目提供准确答案。',
                    '',
                    '【输出格式】必须是纯JSON，格式如下：',
                    '{',
                    '  "answers": [',
                    '    {"questionNumber": 1, "answer": "答案内容"},',
                    '    {"questionNumber": 2, "answer": "答案内容"}',
                    '  ]',
                    '}',
                    '',
                    '【题目列表】',
                    questionsText,
                    '',
                    '【答题要求】',
                    '1. 对于选择题（单选题/多选题）：',
                    '   - 题目JSON中的 options 字段包含了各选项内容（label是字母，text是选项内容）',
                    '   - 请仔细阅读各选项内容，判断哪个/哪些是正确答案',
                    '   - 必须返回选项字母，如 "A" 或 "A,C" 或 "B,D"',
                    '   - 不要返回选项的具体内容文字',
                    '   - 多选题用逗号分隔多个字母',
                    '2. 对于判断题：',
                    '   - 选项A通常是"对"，选项B通常是"错"',
                    '   - 返回 "A" 表示正确/对',
                    '   - 返回 "B" 表示错误/错',
                    '   - 也可以直接返回 "正确"/"对" 或 "错误"/"错"（系统会自动映射）',
                    '3. 对于简答题/填空题：',
                    '   - 答案要准确、完整、有条理',
                    '   - 简答题要分点作答，使用\\n换行',
                    '   - 单空填空题：直接给出答案内容',
                    '   - 多空填空题（题目中有多个____）：用逗号分隔各空答案，如 "答案1, 答案2, 答案3"',
                    '4. 直接输出JSON，不要用```包裹'
                ].join('\n');

                navigator.clipboard.writeText(promptText).then(() => {
                    showStatus(`成功提取 ${response.questions.length} 道题目，Prompt+JSON 已复制到剪贴板！`, 'success');
                });
            } else {
                showStatus('提取失败：' + (response?.error || '未知错误'), 'error');
            }
        });

    } catch (error) {
        showStatus('提取错误：' + error.message, 'error');
    }
});

document.getElementById('clearBtn').addEventListener('click', () => {
    document.getElementById('jsonInput').value = '';
    document.getElementById('status').style.display = 'none';
});

function showStatus(message, type) {
    const statusDiv = document.getElementById('status');
    statusDiv.textContent = message;
    statusDiv.className = 'status ' + type;

    if (type === 'success') {
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }
}
