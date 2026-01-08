# 更新日志

## v2.0.0 (2026-01-08)

### 🔥 重大重构 - 全面适配超星新版界面

#### 问题分析
通过 Playwright MCP 工具分析发现：
1. **选择题无input标签**：使用 `<div role="radio/checkbox">` ARIA元素
2. **虚拟滚动机制**：题目DOM懒加载，只有可见区域存在实际元素
3. **选项结构变化**：选项字母在 `<span data="A">` 中，内容在 `.answer_p`
4. **判断题特殊结构**：`data="true"`（A选项-对）和 `data="false"`（B选项-错），`qtype="3"`
5. **iframe可访问**：UEditor富文本iframe可以正常访问和填充

#### 核心修复

**content.js - fillInDocument()**
- ✅ 新增 `selectARIAChoices()` 函数处理 ARIA 选项
  - 通过 `[role="radio"], [role="checkbox"]` 定位选项
  - 通过 `span[data]` 属性匹配选项字母
  - **判断题特殊映射**：A→data="true"，B→data="false"
  - 通过 className 判断选中状态（`answerBg_r`, `answerBg_s`）
  - 使用 `.click()` 触发选择，延迟100ms等待状态更新
- ✅ 题目定位逻辑优化
  - 查找 `.questionLi` 容器
  - 通过 `h3` 标题文本正则匹配题号（支持 "1." 或 "题目 1."）
  - 回退方案：按题号索引直接定位
- ✅ 判断题智能处理
  - "正确"/"对" 自动映射为 A
  - "错误"/"错" 自动映射为 B
- ✅ 填空题iframe改进
  - 在题目容器内精确查找iframe
  - 访问 `contentDocument.body[contenteditable="true"]`
  - 支持富文本HTML填充（换行转 `<br>`）
  - 回退：按题号索引查找全局iframe

**content.js - extractOptions()**
- ✅ 优先提取ARIA结构选项
  - 查找 `[role="radio"], [role="checkbox"]`
  - 提取 `span[data]` 的选项字母
  - 提取 `.answer_p` 的选项内容
  - **判断题识别**：通过 `qtype="3"` 识别判断题，使用显示字母A/B而非data值
  - 自动判断单选/多选/判断题型
- ✅ 保留旧版input结构兼容

**popup.js - Prompt优化**
- ✅ 明确告知AI选择题返回字母格式
  - 单选："A"
  - 多选："A,C" 或 "B,D"
- ✅ 说明 `options` 字段结构和用途
- ✅ **判断题返回规则**：
  - 推荐返回 "A"（对）或 "B"（错）
  - 也支持 "正确"/"对" 或 "错误"/"错"（自动映射）
  - 选项A通常是"对"，选项B通常是"错"

#### 测试验证
- ✅ 通过 Playwright MCP 确认DOM结构
  - radio: `<div role="radio" onclick="addChoice(this)" qid="题目ID">`
  - checkbox: `<div role="checkbox" onclick="addMultipleChoice(this)">`
  - 判断题: `<span data="true">`（A-对）/ `<span data="false">`（B-错），`qtype="3"`
  - iframe: `<body contenteditable="true">` 可正常访问
- ✅ 确认选项提取包含字母和内容
- ✅ 确认24个iframe可访问（非跨域）
- ✅ 判断题A/B映射逻辑测试通过

#### 兼容性
- ✅ 保留旧版input结构回退逻辑
- ✅ 支持多种题目容器选择器
- ✅ 延迟机制避免状态更新冲突

---

## v1.0.0 (初始版本)

基础功能实现：
- 题目提取
- 答案填充（旧版input结构）
- 剪贴板操作
