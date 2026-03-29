<div align="center">

# 🧠 Vibe History

**Your AI Intent Memory Keeper — Record every AI prompt, never forget why you wrote that code**

[![VS Code](https://img.shields.io/badge/VS%20Code-Extension-blue?logo=visualstudiocode)](https://code.visualstudio.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.3.0-green.svg)]()

*Built for Vibe Coders · Works with Cursor / Codex / VS Code · 100% Local Storage*

[中文文档](README.md)

</div>

---

## 💡 The Problem

In the age of Vibe Coding, you send dozens of instructions to AI every day and generate tons of code. But a week later:

> **"Why did I write this? What did I tell the AI?"**

You can't remember. Chat history is scattered across Cursor, Codex, ChatGPT, Claude — impossible to trace back.

**Vibe History is your "intent black box."** It records every AI instruction and links it to your code changes, so future-you (and your team) can always trace the story behind every line of code.

---

## ✨ Features

### 📋 Record & Copy Workflow
Write prompt → click one button → record + copy to clipboard → paste directly to AI chat. **Zero friction.**

### 🔗 Vibe Commit
One click: Record prompt → `git add -A` → `git commit` with prompt in commit message:

```
Add search debounce

🧠 Vibe History
Prompt: Add debounce to search input, 300ms delay, use lodash debounce
```

### 🤖 AI Analysis (Optional)
Configure an API key and get automatic analysis for every prompt:

| Analysis | Description |
|---|---|
| 📋 **Summary** | One-line summary, like a commit message |
| 🏷️ **Tags** | Up to 3 auto-generated keywords |
| 📂 **Category** | feature / bugfix / refactor / style / docs |
| 💡 **Suggestion** | How to write better prompts |

Supports **DeepSeek / OpenAI / Anthropic / Custom API**.

### 📊 Statistics Dashboard
- 🏷️ Category distribution (features vs bugs vs refactors)
- 📈 Weekly trend chart
- 📁 Most active files
- 💡 Auto-insights

### 📤 Export
Export as **Markdown** (for docs/wiki) or **JSON** (for tooling).

### 🌐 Multi-Language
Auto-detects VS Code language. Supports **English**, **简体中文**, and **日本語**.

---

## 🚀 Quick Start

### Install from Source

```bash
git clone https://github.com/your-username/vibe-history.git
cd vibe-history
npm install
npm run compile
```

Press **F5** in VS Code to debug, or package:

```bash
npx @vscode/vsce package
```

### 30-Second Guide

1. Find the **💡 lightbulb icon** in the left activity bar
2. Write your AI instruction in the text box
3. Click **"📋 Record & Copy"**
4. Switch to Cursor/Codex, `Cmd+V` to paste
5. Done!

---

## 🤖 AI Configuration

AI analysis is **optional**. It works great without it, but the experience is richer with it.

```
Cmd+Shift+P → "Vibe History: Configure AI Provider"
```

| Provider | Recommended Model | Cost per Analysis |
|---|---|---|
| 🐋 **DeepSeek** | `deepseek-chat` | ≈ ¥0.01 |
| 🤖 **OpenAI** | `gpt-4o-mini` | ≈ $0.001 |
| 🧠 **Anthropic** | `claude-3-5-haiku` | ≈ $0.001 |
| ⚙️ **Custom** | Any OpenAI-compatible | — |

---

## 📦 Data Storage

```
your-project/
├── .vibe_history/
│   ├── history.json    ← All records (JSON array)
│   └── .gitignore      ← Auto-created, keeps data out of git
```

- **100% local storage** — no data uploaded anywhere
- API keys stored in VS Code global settings
- `.vibe_history/` is gitignored by default

---

## 🛠️ Development

```bash
git clone https://github.com/your-username/vibe-history.git
cd vibe-history
npm install
npm run compile && node out/test.js  # Run 27 automated tests
```

### Project Structure

```
src/
├── extension.ts        # Entry: commands, startup checks, timeline/dashboard UI
├── SidebarProvider.ts  # Sidebar WebView (input, search, history list)
├── storage.ts          # Local JSON storage (CRUD, search, stats, export)
├── gitHelper.ts        # Git operations (change detection, Vibe Commit)
├── aiService.ts        # AI analysis (multi-provider, interactive config)
├── i18n.ts             # Internationalization (en, zh-CN, ja)
└── uuid.ts             # UUID generation (zero dependencies)
```

---

## 🤝 Contributing

Issues and PRs welcome! If this project helps you, please ⭐ Star it.

## 📄 License

[MIT](LICENSE) © 2026 Vibe History Contributors
