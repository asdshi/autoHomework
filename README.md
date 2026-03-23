# 超星学习通半自动答题

English version is available below. See section: English.

## 项目背景
各种水课老师总会布置一些零散又重复的作业。作为 CS 学生，很多人第一反应是先找自动化工具，但市面上不少扩展要么绑定付费题库，要么要求额外购买 API。这个项目就是在开源精神、白嫖心态以及对国内免费大模型 Web 应用的尊重下做的一次 vibecoding 尝试：先把题目提取出来，发给豆包这类在线模型生成答案，再把答案复制回来批量填充。


## 功能说明
半自动填充超星学习通作业答案的 Chrome 浏览器扩展。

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
