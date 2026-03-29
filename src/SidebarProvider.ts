import * as vscode from 'vscode';
import { VibeStorage } from './storage';
import { GitHelper } from './gitHelper';
import { AIService } from './aiService';
import { t } from './i18n';

export class SidebarProvider implements vscode.WebviewViewProvider {
    private _view?: vscode.WebviewView;

    constructor(
        private readonly _extensionUri: vscode.Uri,
        private readonly _storage: VibeStorage,
        private readonly _gitHelper: GitHelper
    ) {}

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        _context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        this._updateWebview();

        // Handle messages from the webview
        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.type) {
                case 'recordPrompt': {
                    await this._handleRecordPrompt(message.prompt, false);
                    break;
                }
                case 'recordAndCopy': {
                    await this._handleRecordPrompt(message.prompt, true);
                    break;
                }
                case 'deleteRecord': {
                    await this._storage.deleteRecord(message.id);
                    this._updateWebview();
                    break;
                }
                case 'openTimeline': {
                    vscode.commands.executeCommand('vibeHistory.openTimeline');
                    break;
                }
                case 'configureAI': {
                    vscode.commands.executeCommand('vibeHistory.configureAI');
                    break;
                }
                case 'openDashboard': {
                    vscode.commands.executeCommand('vibeHistory.showDashboard');
                    break;
                }
                case 'vibeCommit': {
                    vscode.commands.executeCommand('vibeHistory.vibeCommit');
                    break;
                }
                case 'exportMd': {
                    vscode.commands.executeCommand('vibeHistory.exportMarkdown');
                    break;
                }
                case 'search': {
                    this._updateWebview(message.query);
                    break;
                }
            }
        });
    }

    private async _handleRecordPrompt(prompt: string, copyToClipboard: boolean) {
        const changedFiles = await this._gitHelper.getChangedFiles();

        // Copy to clipboard if requested
        if (copyToClipboard) {
            await vscode.env.clipboard.writeText(prompt);
        }

        // Save record first (without AI analysis)
        const record = await this._storage.addRecord({
            prompt,
            filesChanged: changedFiles,
            tags: []
        });

        const copyMsg = copyToClipboard ? ` 📋 ${t('ext.recordAndCopy.done')}` : '';
        vscode.window.showInformationMessage(
            `${t('ext.recorded')}!${copyMsg}`
        );
        this._updateWebview();

        // Run AI analysis in background if enabled
        if (AIService.isEnabled()) {
            const analysis = await AIService.analyzePrompt(prompt);
            if (analysis) {
                // Update the record we just saved
                const records = await this._storage.getAllRecords();
                const idx = records.findIndex(r => r.id === record.id);
                if (idx >= 0) {
                    records[idx].summary = analysis.summary;
                    records[idx].tags = analysis.tags;
                    records[idx].category = analysis.category;
                    records[idx].suggestion = analysis.suggestion;
                    // Re-save by deleting and re-adding is clunky; directly save
                    await this._storage.deleteRecord(record.id);
                    await this._storage.addRecord({
                        prompt,
                        filesChanged: changedFiles,
                        tags: analysis.tags,
                        summary: analysis.summary,
                        category: analysis.category,
                        suggestion: analysis.suggestion,
                    });
                    this._updateWebview();

                    if (analysis.suggestion) {
                        vscode.window.showInformationMessage(
                            `💡 ${analysis.suggestion}`, t('ext.gotIt')
                        );
                    }
                }
            }
        }
    }

    public refresh() {
        this._updateWebview();
    }

    private async _updateWebview(searchQuery?: string) {
        if (!this._view) {return;}

        const records = searchQuery
            ? await this._storage.searchRecords(searchQuery)
            : await this._storage.getAllRecords();

        const aiEnabled = AIService.isEnabled();
        this._view.webview.html = this._getHtml(records, aiEnabled, searchQuery);
    }

    private _getHtml(records: any[], aiEnabled: boolean, searchQuery?: string): string {
        const categoryEmoji: Record<string, string> = {
            feature: '✨', bugfix: '🐛', refactor: '♻️',
            style: '🎨', docs: '📝', other: '📦'
        };

        const recordsHtml = records.slice(0, 50).map(r => {
            const date = new Date(r.timestamp);
            const timeAgo = this._getTimeAgo(date);
            const filesHtml = (r.filesChanged || [])
                .map((f: string) => `<span class="file-chip">${this._escapeHtml(f)}</span>`)
                .join('');
            const tagsHtml = (r.tags || [])
                .map((t: string) => `<span class="tag-chip">${this._escapeHtml(t)}</span>`)
                .join('');
            const catIcon = categoryEmoji[r.category] || '';

            return `
                <div class="record-card" data-id="${r.id}">
                    <div class="record-header">
                        <span class="record-time" title="${date.toLocaleString('zh-CN')}">${catIcon} ${timeAgo}</span>
                        <button class="delete-btn" onclick="deleteRecord('${r.id}')" title="删除">×</button>
                    </div>
                    ${r.summary ? `<div class="record-summary">${this._escapeHtml(r.summary)}</div>` : ''}
                    <div class="record-prompt">${this._escapeHtml(r.prompt)}</div>
                    ${tagsHtml ? `<div class="record-tags">${tagsHtml}</div>` : ''}
                    ${filesHtml ? `<div class="record-files">${filesHtml}</div>` : ''}
                    ${r.suggestion ? `<div class="record-suggestion">💡 ${this._escapeHtml(r.suggestion)}</div>` : ''}
                </div>
            `;
        }).join('');

        const aiStatusHtml = aiEnabled
            ? `<span class="stat-badge ai-on" title="${t('sidebar.aiOnTip')}">${t('sidebar.aiOn')}</span>`
            : `<span class="stat-badge ai-off" onclick="configureAI()" style="cursor:pointer" title="${t('sidebar.aiOffTip')}">${t('sidebar.aiOff')}</span>`;

        return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        :root {
            --bg-primary: var(--vscode-editor-background);
            --bg-secondary: var(--vscode-sideBar-background);
            --text-primary: var(--vscode-editor-foreground);
            --text-secondary: var(--vscode-descriptionForeground);
            --border: var(--vscode-panel-border);
            --accent: var(--vscode-textLink-foreground, #58a6ff);
            --input-bg: var(--vscode-input-background);
            --input-border: var(--vscode-input-border);
            --button-bg: var(--vscode-button-background);
            --button-fg: var(--vscode-button-foreground);
            --button-hover: var(--vscode-button-hoverBackground);
            --success: #7ee787;
            --danger: #f85149;
            --warning: #f0883e;
            --purple: #bc8cff;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }

        body {
            font-family: var(--vscode-font-family);
            font-size: var(--vscode-font-size);
            color: var(--text-primary);
            padding: 0;
            overflow-x: hidden;
        }

        .header {
            padding: 16px 14px 12px;
            border-bottom: 1px solid var(--border);
        }

        .header h2 {
            font-size: 1.1em;
            font-weight: 600;
            margin-bottom: 4px;
        }

        .header .subtitle {
            font-size: 0.8em;
            color: var(--text-secondary);
        }

        .stats {
            display: flex;
            gap: 8px;
            margin-top: 8px;
            flex-wrap: wrap;
        }

        .stat-badge {
            font-size: 0.72em;
            padding: 2px 8px;
            border-radius: 10px;
            background: color-mix(in srgb, var(--accent) 15%, transparent);
            color: var(--accent);
        }

        .ai-on {
            background: color-mix(in srgb, var(--success) 15%, transparent);
            color: var(--success);
        }

        .ai-off {
            background: color-mix(in srgb, var(--text-secondary) 15%, transparent);
            color: var(--text-secondary);
        }

        .ai-off:hover {
            background: color-mix(in srgb, var(--accent) 20%, transparent);
            color: var(--accent);
        }

        /* === Input Section === */
        .input-section {
            padding: 14px;
            border-bottom: 1px solid var(--border);
        }

        .prompt-textarea {
            width: 100%;
            min-height: 80px;
            max-height: 200px;
            padding: 10px 12px;
            border: 1px solid var(--input-border);
            border-radius: 8px;
            background: var(--input-bg);
            color: var(--text-primary);
            font-family: inherit;
            font-size: 0.9em;
            line-height: 1.5;
            resize: vertical;
            outline: none;
            transition: border-color 0.2s;
        }

        .prompt-textarea:focus {
            border-color: var(--accent);
        }

        .prompt-textarea::placeholder {
            color: var(--text-secondary);
            opacity: 0.7;
        }

        .input-actions {
            display: flex;
            gap: 6px;
            margin-top: 10px;
        }

        .btn {
            padding: 8px 12px;
            border: none;
            border-radius: 6px;
            font-size: 0.82em;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
        }

        .btn:hover { transform: translateY(-1px); }
        .btn:active { transform: translateY(0); }

        .btn-primary {
            flex: 1;
            background: var(--button-bg);
            color: var(--button-fg);
        }
        .btn-primary:hover { background: var(--button-hover); }

        .btn-copy {
            flex: 1;
            background: color-mix(in srgb, var(--purple) 20%, transparent);
            color: var(--purple);
            border: 1px solid color-mix(in srgb, var(--purple) 30%, transparent);
        }
        .btn-copy:hover {
            background: color-mix(in srgb, var(--purple) 30%, transparent);
        }

        .btn-icon {
            padding: 8px;
            background: transparent;
            color: var(--text-primary);
            border: 1px solid var(--border);
        }
        .btn-icon:hover {
            border-color: var(--accent);
            color: var(--accent);
        }

        /* === Search === */
        .search-section { padding: 10px 14px; }

        .search-input {
            width: 100%;
            padding: 7px 12px;
            border: 1px solid var(--input-border);
            border-radius: 6px;
            background: var(--input-bg);
            color: var(--text-primary);
            font-size: 0.85em;
            outline: none;
            transition: border-color 0.2s;
        }
        .search-input:focus { border-color: var(--accent); }

        /* === Records === */
        .records-list { padding: 6px 14px 14px; }

        .record-card {
            background: color-mix(in srgb, var(--bg-primary) 50%, transparent);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 12px;
            margin-bottom: 8px;
            transition: all 0.2s;
            animation: slideIn 0.3s ease-out;
        }
        @keyframes slideIn {
            from { opacity: 0; transform: translateY(-8px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .record-card:hover { border-color: var(--accent); }

        .record-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 6px;
        }

        .record-time {
            font-size: 0.75em;
            color: var(--text-secondary);
        }

        .delete-btn {
            width: 20px; height: 20px;
            border: none; background: transparent;
            color: var(--text-secondary);
            font-size: 1.1em; cursor: pointer;
            border-radius: 4px;
            display: flex; align-items: center; justify-content: center;
            opacity: 0; transition: all 0.2s;
        }
        .record-card:hover .delete-btn { opacity: 1; }
        .delete-btn:hover {
            background: color-mix(in srgb, var(--danger) 20%, transparent);
            color: var(--danger);
        }

        .record-summary {
            font-size: 0.88em;
            font-weight: 600;
            color: var(--accent);
            margin-bottom: 4px;
        }

        .record-prompt {
            font-size: 0.85em;
            line-height: 1.5;
            color: var(--text-secondary);
            word-break: break-word;
        }

        .record-tags {
            display: flex;
            flex-wrap: wrap;
            gap: 4px;
            margin-top: 6px;
        }

        .tag-chip {
            font-size: 0.68em;
            padding: 1px 7px;
            border-radius: 10px;
            background: color-mix(in srgb, var(--purple) 15%, transparent);
            color: var(--purple);
        }

        .record-files {
            display: flex;
            flex-wrap: wrap;
            gap: 4px;
            margin-top: 6px;
        }

        .file-chip {
            font-size: 0.68em;
            padding: 1px 7px;
            border-radius: 10px;
            background: color-mix(in srgb, var(--success) 12%, transparent);
            color: var(--success);
            font-family: var(--vscode-editor-font-family, monospace);
        }

        .record-suggestion {
            margin-top: 8px;
            padding: 6px 10px;
            background: color-mix(in srgb, var(--warning) 10%, transparent);
            border-left: 2px solid var(--warning);
            border-radius: 0 6px 6px 0;
            font-size: 0.78em;
            color: var(--warning);
            line-height: 1.4;
        }

        .empty-state {
            text-align: center;
            padding: 40px 20px;
            color: var(--text-secondary);
        }
        .empty-state .emoji { font-size: 2.5em; margin-bottom: 12px; }
        .empty-state p { font-size: 0.85em; line-height: 1.6; }

        .shortcut-hint {
            text-align: center;
            padding: 8px;
            font-size: 0.7em;
            color: var(--text-secondary);
            opacity: 0.6;
        }
        kbd {
            padding: 1px 5px;
            border: 1px solid var(--border);
            border-radius: 3px;
            font-size: 0.9em;
            background: var(--input-bg);
        }
    </style>
</head>
<body>
    <div class="header">
        <h2>${t('sidebar.title')}</h2>
        <div class="subtitle">${t('sidebar.subtitle')}</div>
        <div class="stats">
            <span class="stat-badge">📝 ${records.length} ${t('sidebar.records')}</span>
            ${aiStatusHtml}
        </div>
    </div>

    <div class="input-section">
        <textarea
            class="prompt-textarea"
            id="promptInput"
            placeholder="${t('sidebar.promptPlaceholder')}"
            rows="3"
        ></textarea>
        <div class="input-actions">
            <button class="btn btn-primary" onclick="recordPrompt()">
                ${t('sidebar.record')}
            </button>
            <button class="btn btn-copy" onclick="recordAndCopy()">
                ${t('sidebar.recordCopy')}
            </button>
        </div>
        <div class="input-actions" style="margin-top:6px">
            <button class="btn btn-icon" onclick="vibeCommit()" title="Vibe Commit">${t('sidebar.commit')}</button>
            <button class="btn btn-icon" onclick="openDashboard()" title="Dashboard">📊</button>
            <button class="btn btn-icon" onclick="openTimeline()" title="Timeline">📅</button>
            <button class="btn btn-icon" onclick="exportMd()" title="Export">📤</button>
        </div>
    </div>

    <div class="search-section">
        <input type="text" class="search-input" id="searchInput"
            placeholder="${t('sidebar.searchPlaceholder')}"
            value="${searchQuery ? this._escapeHtml(searchQuery) : ''}"
            oninput="debounceSearch()">
    </div>

    <div class="records-list">
        ${records.length > 0 ? recordsHtml : `
            <div class="empty-state">
                <div class="emoji">💡</div>
                <p>${t('sidebar.empty')}<br>${t('sidebar.emptyHint')}</p>
            </div>
        `}
    </div>

    <div class="shortcut-hint">
        <kbd>Cmd</kbd>+<kbd>Enter</kbd> ${t('sidebar.shortcut')}
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        let searchTimer = null;

        document.getElementById('promptInput').focus();

        function recordPrompt() {
            const input = document.getElementById('promptInput');
            const prompt = input.value.trim();
            if (!prompt) {
                input.style.borderColor = 'var(--danger)';
                setTimeout(() => { input.style.borderColor = ''; }, 1000);
                return;
            }
            vscode.postMessage({ type: 'recordPrompt', prompt: prompt });
            input.value = '';
        }

        function recordAndCopy() {
            const input = document.getElementById('promptInput');
            const prompt = input.value.trim();
            if (!prompt) {
                input.style.borderColor = 'var(--danger)';
                setTimeout(() => { input.style.borderColor = ''; }, 1000);
                return;
            }
            vscode.postMessage({ type: 'recordAndCopy', prompt: prompt });
            input.value = '';
        }

        function deleteRecord(id) {
            vscode.postMessage({ type: 'deleteRecord', id: id });
        }

        function openTimeline() {
            vscode.postMessage({ type: 'openTimeline' });
        }

        function configureAI() {
            vscode.postMessage({ type: 'configureAI' });
        }

        function openDashboard() {
            vscode.postMessage({ type: 'openDashboard' });
        }

        function vibeCommit() {
            vscode.postMessage({ type: 'vibeCommit' });
        }

        function exportMd() {
            vscode.postMessage({ type: 'exportMd' });
        }

        function debounceSearch() {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                const query = document.getElementById('searchInput').value.trim();
                vscode.postMessage({ type: 'search', query: query });
            }, 300);
        }

        document.getElementById('promptInput').addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                recordPrompt();
            }
        });
    </script>
</body>
</html>`;
    }

    private _getTimeAgo(date: Date): string {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMin = Math.floor(diffMs / 60000);
        const diffHour = Math.floor(diffMs / 3600000);
        const diffDay = Math.floor(diffMs / 86400000);

        if (diffMin < 1) {return '刚刚';}
        if (diffMin < 60) {return `${diffMin} 分钟前`;}
        if (diffHour < 24) {return `${diffHour} 小时前`;}
        if (diffDay < 7) {return `${diffDay} 天前`;}
        return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
    }

    private _escapeHtml(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}
