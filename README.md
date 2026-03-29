<div align="center">

# 🧠 Vibe History

**意图记忆管家 — 记录你的 AI Prompt，永远不再忘记为什么写了这段代码**

[![VS Code](https://img.shields.io/badge/VS%20Code-Extension-blue?logo=visualstudiocode)](https://code.visualstudio.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.3.0-green.svg)]()

*专为 Vibe Coder 设计 · 适配 Cursor / Codex / VS Code · 纯本地存储*

[English](README_EN.md)

</div>

---

## 💡 解决什么问题？

在 Vibe Coding 的时代，你每天给 AI 发几十条指令，写了大量代码。但一周后你回看代码：

> **"这段为什么要这么写？当时给 AI 说了什么？"**

你不记得了。对话记录散落在 Cursor、Codex、ChatGPT、Claude 各处，根本找不回来。

**Vibe History 就是解决这个痛点的。** 它像一个"意图黑匣子"，帮你记录每次给 AI 的指令，并自动绑定代码变更，让未来的你（和你的团队）永远能追溯每一行代码背后的意图。

---

## ✨ 核心功能

### 📋 记录 & 复制工作流

写 Prompt → 点一个按钮 → 自动记录 + 复制到剪贴板 → 直接粘贴到 AI 对话框

**零摩擦，不打断你的工作流。**

### 🔗 Vibe Commit

一键完成：记录 Prompt → `git add -A` → `git commit`

Prompt 自动写入 commit message，以后 `git log` 就能看到每次提交对应的 AI 指令：

```
添加搜索防抖功能

🧠 Vibe History
Prompt: 给搜索框加上防抖功能，延迟300ms，使用lodash的debounce
```

### 🤖 AI 智能分析（可选）

配置 API Key 后，每次记录 Prompt 自动获得：

| 分析项 | 说明 | 示例 |
|---|---|---|
| 📋 **一句话总结** | 像 git commit message 一样精炼 | `"添加搜索防抖功能"` |
| 🏷️ **自动标签** | 最多 3 个关键词 | `搜索` `前端` `UX` |
| 📂 **分类** | feature / bugfix / refactor / style / docs | `feature` |
| 💡 **优化建议** | 如何让你的 Prompt 写得更好 | `"建议指定延迟时间"` |

支持 **DeepSeek / OpenAI / Anthropic / 自定义 API**，你选服务商和模型。

### 📊 统计仪表盘

查看你的 AI 编程行为洞察：
- 🏷️ 类型分布（新功能 vs 修 Bug vs 重构）
- 📈 本周趋势图
- 📁 最活跃的文件
- 💡 自动洞察（"70% 的工作在修 Bug，该重构了！"）

### 📤 数据导出

- **Markdown** — 可以直接放进项目 Wiki 或文档
- **JSON** — 方便其他工具二次处理

---

## 🚀 快速上手

### 安装

```bash
# 从源码安装
git clone https://github.com/your-username/vibe-history.git
cd vibe-history
npm install
npm run compile
```

然后在 VS Code 中按 **F5** 启动调试，或打包安装：

```bash
npx @vscode/vsce package
# 生成 vibe-history-0.3.0.vsix
# VS Code → Extensions → ··· → Install from VSIX
```

### 30 秒上手

1. 打开 VS Code，左侧活动栏找到 **💡 灯泡图标**
2. 在文本框写下你要给 AI 的指令
3. 点 **「📋 记录 & 复制」**
4. 切换到 Cursor / Codex，`Cmd+V` 粘贴
5. 搞定！

### 命令面板

按 `Cmd+Shift+P`（Windows: `Ctrl+Shift+P`），输入 `Vibe History`：

| 命令 | 功能 |
|---|---|
| `Record Prompt` | 快速记录 Prompt |
| `Record Prompt & Copy to Clipboard` | 记录 + 复制到剪贴板 |
| `Record Prompt & Git Commit` | 记录 + 自动 Git Commit |
| `Open Timeline` | 意图时间线（可搜索） |
| `Show Statistics Dashboard` | 统计仪表盘 |
| `Export as Markdown` | 导出 Markdown |
| `Export as JSON` | 导出 JSON |
| `Configure AI Provider` | 配置 AI 分析 |

---

## 🤖 配置 AI 分析

AI 分析是**可选功能**，不配也完全能用。配了之后体验更好。

### 交互式配置（推荐）

```
Cmd+Shift+P → "Vibe History: Configure AI Provider"
```

按提示选择服务商 → 输入 API Key → 选模型 → 完成！

### 手动配置

在 VS Code Settings 中搜索 `vibeHistory.ai`：

| 设置项 | 说明 | 默认值 |
|---|---|---|
| `vibeHistory.ai.enabled` | 启用 AI 分析 | `false` |
| `vibeHistory.ai.provider` | 服务商 | `deepseek` |
| `vibeHistory.ai.apiKey` | API Key | - |
| `vibeHistory.ai.model` | 模型名称（留空用默认） | - |
| `vibeHistory.ai.baseUrl` | 自定义 API 地址 | - |

### 服务商对比

| 服务商 | 推荐模型 | 每次分析成本 | 说明 |
|---|---|---|---|
| 🐋 **DeepSeek** | `deepseek-chat` | ≈ ¥0.01 | 便宜好用，推荐 |
| 🤖 **OpenAI** | `gpt-4o-mini` | ≈ $0.001 | 质量稳定 |
| 🧠 **Anthropic** | `claude-3-5-haiku` | ≈ $0.001 | 理解力强 |
| ⚙️ **自定义** | 任意 | - | 兼容 OpenAI 格式的都行 |

---

## 📦 数据存储

```
你的项目/
├── .vibe_history/
│   ├── history.json    ← 所有记录（JSON 数组）
│   └── .gitignore      ← 自动创建，防止数据被提交
```

- **纯本地存储**，不上传任何数据到云端
- API Key 保存在 VS Code 全局设置中（`settings.json`）
- `.vibe_history/` 默认被 `.gitignore` 排除，你的 Prompt 不会泄露到 Git

### 每条记录的数据结构

```json
{
  "id": "uuid",
  "timestamp": "2026-03-29T22:50:00.000Z",
  "prompt": "给搜索框加上防抖功能",
  "summary": "添加搜索防抖功能",
  "tags": ["搜索", "前端", "UX"],
  "category": "feature",
  "suggestion": "建议指定延迟时间，如 300ms",
  "filesChanged": ["src/search.ts", "src/hooks/useDebounce.ts"],
  "gitCommitHash": "a1b2c3d"
}
```

---

## 🛠️ 参与开发

### 环境要求

- Node.js ≥ 18
- VS Code ≥ 1.85

### 开发

```bash
git clone https://github.com/your-username/vibe-history.git
cd vibe-history
npm install
npm run compile
```

按 **F5** 启动 Extension Development Host 进行调试。

### 运行测试

```bash
npm run compile && node out/test.js
```

### 项目结构

```
src/
├── extension.ts        # 入口：命令注册、启动检查、时间线/仪表盘 UI
├── SidebarProvider.ts  # 侧边栏 WebView（输入、搜索、历史列表）
├── storage.ts          # 本地 JSON 存储（CRUD、搜索、统计、导出）
├── gitHelper.ts        # Git 操作（文件检测、Vibe Commit、仓库检查）
├── aiService.ts        # AI 分析（多服务商、交互配置、响应解析）
└── uuid.ts             # UUID 生成（零依赖）
```

---

## 🗺️ Roadmap

- [ ] 自动检测 Cursor / Copilot 对话并记录
- [ ] 意图关联可视化（哪些 Prompt 互相关联）
- [ ] 团队协作模式（共享意图记录）
- [ ] Prompt 模板库

---

## 🤝 贡献

欢迎 Issue 和 PR！

如果这个项目对你有帮助，请 ⭐ Star 支持一下。

## 📄 License

[MIT](LICENSE) © 2026 Vibe History Contributors
