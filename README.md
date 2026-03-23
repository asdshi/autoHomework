# 超星作业半自动填充助手

English version is available below. See section: English.

## ⚠️ 重要更新（2026-01-10）

多空填空题支持：
- 修复了多空填空题所有答案填入第一个空的问题
- 现在支持自动将答案分配到各个空格中
- AI 需要用逗号分隔多个答案，例如：答案1, 答案2, 答案3

填充逻辑已重写，适配超星新版界面。

超星作业系统使用了 ARIA 虚拟列表渲染和懒加载机制，旧版逻辑已失效。

### 核心改动
1. 选择题：适配 role="radio/checkbox" 的 ARIA 元素，不再依赖 input 标签
2. 填空题：
   - 优化 UEditor iframe 访问，按题号精确定位
   - 支持多空填空题，自动分配答案到各空格
   - 智能识别答案分隔符（逗号、分号、换行等）
3. 题目定位：通过 .questionLi 容器 + h3 标题精确匹配题号
4. 虚拟滚动：自动处理懒加载，确保元素存在后再操作

### 已知限制
- 页面必须滚动到题目可见区域才能填充（虚拟滚动机制）
- 判断题需要 AI 返回字母（A=正确，B=错误）或文字（正确/错误）
- 多空填空题的答案数量需要与空格数量匹配

## 功能说明
自动填充超星学习通作业答案的 Chrome 浏览器扩展。

## 安装步骤

### 1. 加载插件
1. 打开 Chrome 浏览器
2. 在地址栏输入：chrome://extensions/
3. 打开右上角 开发者模式
4. 点击 加载已解压的扩展程序
5. 选择当前文件夹 autoHomework

### 2. 添加图标（可选）
建议准备三个尺寸图标：
- icon16.png (16x16)
- icon48.png (48x48)
- icon128.png (128x128)

如果没有图标，扩展会显示默认图标，不影响功能。

## 使用流程

### 第一步：提取题目
1. 打开超星作业页面
2. 点击浏览器工具栏中的扩展图标
3. 点击 提取题目
4. 题目 JSON 会自动复制到剪贴板

### 第二步：获取答案
将提取出的题目 JSON 粘贴给 AI，要求其严格按 JSON 返回。

示例输出格式：

{
  "answers": [
    {
      "questionNumber": 1,
      "answer": "你的答案内容"
    }
  ]
}

### 第三步：填充答案
1. 复制 AI 生成的 JSON 答案
2. 打开扩展弹窗
3. 粘贴到输入框
4. 点击 填充答案
5. 等待自动填充完成

## JSON 格式示例

输入格式（题目）：

[
  {
    "questionNumber": 1,
    "question": "示例题目",
    "type": "简答题"
  }
]

输出格式（答案）：

{
  "answers": [
    {
      "questionNumber": 1,
      "answer": "示例答案"
    }
  ]
}

多空填空题答案格式：
- 正确：平移, 旋转, 缩放, 错切, 镜像
- 错误：用换行逐条分隔，或返回数组

## 注意事项
1. 权限问题：扩展需要访问超星网站权限
2. 页面结构：如果超星更新页面结构，可能需要更新选择器
3. 填充速度：默认包含延迟，尽量模拟人工操作
4. 手动检查：填充后请检查答案是否对应
5. 提交确认：提交前务必再次核对答案

## 故障排除

无法提取题目：
- 检查是否在正确的作业页面
- 刷新页面后重试
- 查看浏览器控制台是否有错误

无法填充答案：
- 检查 JSON 格式
- 确认题号是否对应
- 检查题目是否可编辑（已提交作业不可修改）
- 多空题检查答案数量是否匹配

## 开发信息
- 版本：1.0
- 兼容：Chrome 88+
- 适配网站：*.chaoxing.com

## 免责声明
本项目仅供学习交流与流程自动化研究使用。请遵守课程与平台规则，独立完成学习任务。

---

## English

### Overview
Chaoxing Homework Semi-Auto Fill Assistant is a Chrome extension that helps extract questions and fill answers on Chaoxing homework pages.

### Latest update (2026-01-10)
- Fixed multi-blank fill-in questions where all parts were previously written into the first blank
- Added automatic answer splitting and assignment for multiple blanks
- Improved compatibility with Chaoxing's ARIA-based UI and virtual rendering behavior

### Features
1. Extract questions as JSON
2. Paste AI-generated JSON answers into popup
3. Fill answers automatically by question number
4. Support single choice, multiple choice, true/false, single-blank and multi-blank questions

### Installation
1. Open Chrome and go to chrome://extensions/
2. Enable Developer mode
3. Click Load unpacked
4. Select this project folder: autoHomework

### Usage
1. Open a Chaoxing homework page
2. Click extension icon and extract questions
3. Send question JSON to an AI assistant and request strict JSON output
4. Paste answer JSON into extension popup and run fill action

Answer JSON format:

{
  "answers": [
    {
      "questionNumber": 1,
      "answer": "Your answer"
    }
  ]
}

For multi-blank questions, separate parts with commas:

answer1, answer2, answer3

### Known limitations
- Due to virtual scrolling, target questions must be rendered and visible before filling
- For true/false questions, use A/B or true/false text mapped to A/B
- Multi-blank answer part count should match blank count

### Compatibility
- Chrome 88+
- Chaoxing domains: *.chaoxing.com

### Disclaimer
This project is provided for learning and technical research purposes only. Always follow your institution and platform rules.
