import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { SidebarProvider } from './SidebarProvider';
import { VibeStorage } from './storage';
import { GitHelper } from './gitHelper';
import { AIService } from './aiService';
import { initI18n, t } from './i18n';

let lastNotificationTime = 0;

export function activate(context: vscode.ExtensionContext) {
    initI18n();
    console.log(t('ext.activated'));

    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    const storage = new VibeStorage(workspaceRoot);
    const gitHelper = new GitHelper();

    const sidebarProvider = new SidebarProvider(context.extensionUri, storage, gitHelper);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider('vibeHistory.sidebar', sidebarProvider)
    );

    checkEnvironment(context, gitHelper);

    // === COMMANDS ===

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.recordPrompt', async () => {
            const prompt = await vscode.window.showInputBox({
                placeHolder: t('ext.recordPrompt.placeholder'),
                prompt: t('ext.recordPrompt.prompt'),
                ignoreFocusOut: true
            });
            if (prompt) {
                await recordPromptWithAI(prompt, storage, gitHelper, sidebarProvider);
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.recordAndCopy', async () => {
            const prompt = await vscode.window.showInputBox({
                placeHolder: t('ext.recordAndCopy.placeholder'),
                prompt: t('ext.recordAndCopy.prompt'),
                ignoreFocusOut: true
            });
            if (prompt) {
                await vscode.env.clipboard.writeText(prompt);
                await recordPromptWithAI(prompt, storage, gitHelper, sidebarProvider);
                vscode.window.showInformationMessage(t('ext.recordAndCopy.done'));
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.vibeCommit', async () => {
            const prompt = await vscode.window.showInputBox({
                placeHolder: t('ext.vibeCommit.placeholder'),
                prompt: t('ext.vibeCommit.prompt'),
                ignoreFocusOut: true
            });
            if (!prompt) {return;}

            const hasGit = await gitHelper.isGitRepo();
            if (!hasGit) {
                const action = await vscode.window.showWarningMessage(
                    t('git.noRepo'), t('git.initBtn'), t('git.cancel')
                );
                if (action === t('git.initBtn')) {
                    const ok = await gitHelper.initGitRepo();
                    if (ok) {
                        vscode.window.showInformationMessage(t('git.initSuccess'));
                    } else {
                        vscode.window.showErrorMessage(t('git.initFail'));
                        return;
                    }
                } else { return; }
            }

            const changedFiles = await gitHelper.getChangedFiles();
            if (changedFiles.length === 0) {
                vscode.window.showWarningMessage(t('ext.vibeCommit.noChanges'));
                return;
            }

            const record = await storage.addRecord({ prompt, filesChanged: changedFiles, tags: [] });

            let summary: string | undefined;
            if (AIService.isEnabled()) {
                const analysis = await AIService.analyzePrompt(prompt);
                if (analysis) {
                    summary = analysis.summary;
                    await storage.updateRecord(record.id, {
                        summary: analysis.summary, tags: analysis.tags,
                        category: analysis.category, suggestion: analysis.suggestion,
                    });
                }
            }

            const commitHash = await gitHelper.commitWithPrompt(prompt, summary);
            if (commitHash) {
                await storage.updateRecord(record.id, { gitCommitHash: commitHash });
                vscode.window.showInformationMessage(
                    `${t('ext.vibeCommit.success')} [${commitHash.substring(0, 7)}]`
                );
            } else {
                vscode.window.showWarningMessage(t('ext.vibeCommit.fail'));
            }
            sidebarProvider.refresh();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.openTimeline', async () => {
            const panel = vscode.window.createWebviewPanel(
                'vibeTimeline', `${t('timeline.title')} Timeline`,
                vscode.ViewColumn.One,
                { enableScripts: true, retainContextWhenHidden: true }
            );
            const records = await storage.getAllRecords();
            panel.webview.html = getTimelineHtml(records);
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.showDashboard', async () => {
            const panel = vscode.window.createWebviewPanel(
                'vibeDashboard', t('dashboard.title'),
                vscode.ViewColumn.One,
                { enableScripts: true, retainContextWhenHidden: true }
            );
            const stats = await storage.getStats();
            panel.webview.html = getDashboardHtml(stats);
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.exportMarkdown', async () => {
            const md = await storage.exportToMarkdown();
            const savePath = await vscode.window.showSaveDialog({
                defaultUri: vscode.Uri.file(path.join(workspaceRoot || '', 'vibe_history_export.md')),
                filters: { 'Markdown': ['md'] }
            });
            if (savePath) {
                fs.writeFileSync(savePath.fsPath, md, 'utf-8');
                vscode.window.showInformationMessage(`📝 ${t('ext.exported')} ${savePath.fsPath}`);
                const doc = await vscode.workspace.openTextDocument(savePath);
                vscode.window.showTextDocument(doc);
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.exportJSON', async () => {
            const json = await storage.exportToJSON();
            const savePath = await vscode.window.showSaveDialog({
                defaultUri: vscode.Uri.file(path.join(workspaceRoot || '', 'vibe_history_export.json')),
                filters: { 'JSON': ['json'] }
            });
            if (savePath) {
                fs.writeFileSync(savePath.fsPath, json, 'utf-8');
                vscode.window.showInformationMessage(`📦 ${t('ext.exported')} ${savePath.fsPath}`);
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.showHistory', () => {
            vscode.commands.executeCommand('vibeHistory.sidebar.focus');
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vibeHistory.configureAI', async () => {
            await AIService.interactiveConfigure();
            sidebarProvider.refresh();
        })
    );

    // File save notifications
    context.subscriptions.push(
        vscode.workspace.onDidSaveTextDocument((document) => {
            const config = vscode.workspace.getConfiguration('vibeHistory.notifications');
            if (!config.get<boolean>('onSave', true)) {return;}
            if (document.uri.scheme !== 'file') {return;}
            const filePath = document.uri.fsPath;
            if (filePath.includes('.vibe_history') || filePath.includes('node_modules')) {return;}

            const intervalMinutes = config.get<number>('saveInterval', 5);
            const now = Date.now();
            if (now - lastNotificationTime < intervalMinutes * 60 * 1000) {return;}
            lastNotificationTime = now;

            vscode.window.showInformationMessage(
                t('notify.remindRecord'),
                t('notify.record'), t('notify.recordCopy'), t('notify.vibeCommit'), t('notify.dismiss')
            ).then(choice => {
                if (choice === t('notify.record')) {
                    vscode.commands.executeCommand('vibeHistory.recordPrompt');
                } else if (choice === t('notify.recordCopy')) {
                    vscode.commands.executeCommand('vibeHistory.recordAndCopy');
                } else if (choice === t('notify.vibeCommit')) {
                    vscode.commands.executeCommand('vibeHistory.vibeCommit');
                } else if (choice === t('notify.dismiss')) {
                    lastNotificationTime = now + 999999999;
                }
            });
        })
    );
}

// === RECORD WITH AI ===

async function recordPromptWithAI(
    prompt: string, storage: VibeStorage, gitHelper: GitHelper, sidebarProvider: SidebarProvider
) {
    const changedFiles = await gitHelper.getChangedFiles();
    const record = await storage.addRecord({ prompt, filesChanged: changedFiles, tags: [] });

    vscode.window.showInformationMessage(
        `${t('ext.recorded')}: "${prompt.substring(0, 50)}${prompt.length > 50 ? '...' : ''}"`
    );
    sidebarProvider.refresh();

    if (AIService.isEnabled()) {
        const analysis = await AIService.analyzePrompt(prompt);
        if (analysis) {
            await storage.updateRecord(record.id, {
                summary: analysis.summary, tags: analysis.tags,
                category: analysis.category, suggestion: analysis.suggestion,
            });
            sidebarProvider.refresh();
            if (analysis.suggestion) {
                vscode.window.showInformationMessage(`${t('ext.suggestion')} ${analysis.suggestion}`, t('ext.gotIt'));
            }
        }
    }
}

// === ENVIRONMENT CHECK ===

async function checkEnvironment(context: vscode.ExtensionContext, gitHelper: GitHelper) {
    const hasShownWelcome = context.globalState.get('vibeHistory.welcomed', false);
    if (!hasShownWelcome) {
        const action = await vscode.window.showInformationMessage(
            t('welcome.message'),
            t('welcome.openSidebar'), t('welcome.configAI'), t('welcome.learnMore')
        );
        if (action === t('welcome.openSidebar')) {
            vscode.commands.executeCommand('vibeHistory.sidebar.focus');
        } else if (action === t('welcome.configAI')) {
            vscode.commands.executeCommand('vibeHistory.configureAI');
        } else if (action === t('welcome.learnMore')) {
            vscode.window.showInformationMessage(t('welcome.detail'));
        }
        await context.globalState.update('vibeHistory.welcomed', true);
    }

    const hasGit = await gitHelper.isGitRepo();
    if (!hasGit) {
        const action = await vscode.window.showWarningMessage(
            t('git.noRepoStartup'), t('git.initBtn'), t('git.later')
        );
        if (action === t('git.initBtn')) {
            const ok = await gitHelper.initGitRepo();
            if (ok) {
                vscode.window.showInformationMessage(t('git.initSuccessCommit'));
            } else {
                vscode.window.showErrorMessage(t('git.initFail'));
            }
        }
    }

    if (!AIService.isEnabled()) {
        const recordCount = context.globalState.get('vibeHistory.recordCount', 0);
        if (recordCount >= 3 && !context.globalState.get('vibeHistory.aiTipShown', false)) {
            const action = await vscode.window.showInformationMessage(
                t('ai.tip'), t('ai.configure'), t('ai.noThanks')
            );
            if (action === t('ai.configure')) {
                vscode.commands.executeCommand('vibeHistory.configureAI');
            }
            await context.globalState.update('vibeHistory.aiTipShown', true);
        }
    }
}

// === DASHBOARD HTML ===

function getDashboardHtml(stats: any): string {
    const catEmoji: Record<string, string> = {
        feature: '✨', bugfix: '🐛', refactor: '♻️', style: '🎨', docs: '📝', other: '📦'
    };
    const catLabels: Record<string, string> = {
        feature: t('cat.feature'), bugfix: t('cat.bugfix'), refactor: t('cat.refactor'),
        style: t('cat.style'), docs: t('cat.docs'), other: t('cat.other')
    };

    const maxCat = Math.max(...Object.values(stats.categories as Record<string, number>), 1);
    const catBarsHtml = Object.entries(stats.categories as Record<string, number>)
        .sort(([, a], [, b]) => (b as number) - (a as number))
        .map(([cat, count]) => {
            const pct = Math.round(((count as number) / stats.total) * 100);
            const width = Math.round(((count as number) / maxCat) * 100);
            return `<div class="bar-row">
                <span class="bar-label">${catEmoji[cat] || '📦'} ${catLabels[cat] || cat}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
                <span class="bar-value">${count} (${pct}%)</span>
            </div>`;
        }).join('');

    const maxDay = Math.max(...stats.weeklyTrend.map((d: any) => d.count), 1);
    const trendHtml = stats.weeklyTrend.map((d: any) => {
        const h = Math.max(Math.round((d.count / maxDay) * 120), 4);
        return `<div class="trend-bar-wrap">
            <div class="trend-bar" style="height:${h}px">${d.count > 0 ? d.count : ''}</div>
            <div class="trend-label">${d.day}</div>
        </div>`;
    }).join('');

    const topFilesHtml = stats.topFiles.map((f: any) =>
        `<div class="file-row"><span class="file-name">${escapeHtml(f.file)}</span><span class="file-count">${f.count}${t('dashboard.times')}</span></div>`
    ).join('');

    return `<!DOCTYPE html><html><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${t('dashboard.title')}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0d1117;color:#c9d1d9;padding:40px 20px}
.header{text-align:center;margin-bottom:40px}
.header h1{font-size:2em;background:linear-gradient(135deg,#58a6ff,#bc8cff,#f778ba);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:8px}
.header p{color:#8b949e}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;max-width:900px;margin:0 auto}
.card{background:#161b22;border:1px solid #30363d;border-radius:16px;padding:24px;transition:all .3s}
.card:hover{border-color:#58a6ff;box-shadow:0 4px 20px rgba(88,166,255,.08)}
.card h3{font-size:1em;color:#8b949e;margin-bottom:16px;font-weight:500}
.stat-number{font-size:2.8em;font-weight:700;background:linear-gradient(135deg,#58a6ff,#bc8cff);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.stat-sub{font-size:.85em;color:#8b949e;margin-top:4px}
.bar-row{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.bar-label{min-width:80px;font-size:.85em}
.bar-track{flex:1;height:12px;background:#21262d;border-radius:6px;overflow:hidden}
.bar-fill{height:100%;background:linear-gradient(90deg,#58a6ff,#bc8cff);border-radius:6px;transition:width .5s}
.bar-value{min-width:65px;text-align:right;font-size:.8em;color:#8b949e}
.trend-chart{display:flex;align-items:flex-end;justify-content:space-around;gap:8px;height:160px;padding-top:20px}
.trend-bar-wrap{display:flex;flex-direction:column;align-items:center;gap:6px;flex:1}
.trend-bar{width:100%;max-width:40px;background:linear-gradient(180deg,#58a6ff,#bc8cff);border-radius:6px 6px 0 0;display:flex;align-items:flex-start;justify-content:center;font-size:.75em;color:#fff;padding-top:4px;transition:height .5s;min-height:4px}
.trend-label{font-size:.7em;color:#8b949e}
.file-row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #21262d;font-size:.85em}
.file-name{color:#7ee787;font-family:'SF Mono',monospace;font-size:.8em}
.file-count{color:#8b949e;font-size:.8em}
.insight{margin-top:12px;padding:10px 14px;background:rgba(88,166,255,.08);border-left:3px solid #58a6ff;border-radius:0 8px 8px 0;font-size:.85em;color:#79c0ff}
</style></head><body>
<div class="header"><h1>${t('dashboard.title')}</h1><p>${t('dashboard.subtitle')}</p></div>
<div class="grid">
    <div class="card"><h3>${t('dashboard.totalRecords')}</h3><div class="stat-number">${stats.total}</div>
        <div class="stat-sub">${t('dashboard.today')} ${stats.today} · ${t('dashboard.thisWeek')} ${stats.thisWeek}</div></div>
    <div class="card"><h3>${t('dashboard.weeklyTrend')}</h3><div class="trend-chart">${trendHtml}</div></div>
    <div class="card"><h3>${t('dashboard.categoryDist')}</h3>${catBarsHtml || `<div style="color:#8b949e;text-align:center;padding:20px">${t('dashboard.enableAI')}</div>`}
        ${stats.total > 5 ? (() => {
            const sorted = Object.entries(stats.categories as Record<string, number>).sort(([,a],[,b]) => (b as number) - (a as number));
            if (sorted.length > 0) {
                const top = sorted[0];
                const pct = Math.round(((top[1] as number) / stats.total) * 100);
                if (pct > 50) {
                    return `<div class="insight">${catEmoji[top[0]] || '📦'} ${pct}% → ${catLabels[top[0]] || top[0]}. ${top[0] === 'bugfix' ? t('dashboard.insight.bugfix') : t('dashboard.insight.default')}</div>`;
                }
            }
            return '';
        })() : ''}</div>
    <div class="card"><h3>${t('dashboard.topFiles')}</h3>${topFilesHtml || `<div style="color:#8b949e;text-align:center;padding:20px">${t('dashboard.noFiles')}</div>`}</div>
</div></body></html>`;
}

// === TIMELINE HTML ===

function getTimelineHtml(records: any[]): string {
    const catEmoji: Record<string, string> = {
        feature: '✨', bugfix: '🐛', refactor: '♻️', style: '🎨', docs: '📝', other: '📦'
    };

    const recordsHtml = records.map((r, i) => {
        const date = new Date(r.timestamp);
        const dateStr = date.toLocaleDateString('zh-CN', {
            year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
        });
        const filesHtml = (r.filesChanged || [])
            .map((f: string) => `<span class="file-tag">${escapeHtml(f)}</span>`).join('');
        const tagsHtml = (r.tags || [])
            .map((t: string) => `<span class="tag">${escapeHtml(t)}</span>`).join('');
        const catIcon = catEmoji[r.category] || '';

        return `<div class="timeline-item" style="animation-delay:${i * 0.05}s">
            <div class="timeline-dot"></div>
            <div class="timeline-content">
                <div class="timeline-date">${dateStr}</div>
                ${r.summary ? `<div class="timeline-summary">${catIcon} ${escapeHtml(r.summary)}</div>` : ''}
                <div class="timeline-prompt">💬 ${escapeHtml(r.prompt)}</div>
                ${tagsHtml ? `<div class="timeline-tags">${tagsHtml}</div>` : ''}
                ${filesHtml ? `<div class="timeline-files">📁 ${filesHtml}</div>` : ''}
                ${r.suggestion ? `<div class="timeline-suggestion">💡 ${escapeHtml(r.suggestion)}</div>` : ''}
                ${r.gitCommitHash ? `<div class="timeline-commit">🔗 commit: ${r.gitCommitHash.substring(0, 7)}</div>` : ''}
            </div>
        </div>`;
    }).join('');

    return `<!DOCTYPE html><html><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${t('timeline.title')}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0d1117;color:#c9d1d9;padding:40px 20px}
.header{text-align:center;margin-bottom:48px}
.header h1{font-size:2.2em;background:linear-gradient(135deg,#58a6ff,#bc8cff,#f778ba);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:8px}
.header p{color:#8b949e;font-size:1.1em}
.toolbar{max-width:700px;margin:0 auto 30px;display:flex;gap:10px}
.toolbar input{flex:1;padding:12px 20px;border-radius:12px;border:1px solid #30363d;background:#161b22;color:#c9d1d9;font-size:1em;outline:none;transition:border-color .3s}
.toolbar input:focus{border-color:#58a6ff}
.timeline{max-width:700px;margin:0 auto;position:relative;padding-left:30px}
.timeline::before{content:'';position:absolute;left:8px;top:0;bottom:0;width:2px;background:linear-gradient(180deg,#58a6ff,#bc8cff,#f778ba);border-radius:2px}
.timeline-item{position:relative;margin-bottom:24px;animation:fadeIn .5s ease-out both}
@keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
.timeline-dot{position:absolute;left:-26px;top:20px;width:12px;height:12px;border-radius:50%;background:#58a6ff;border:2px solid #0d1117;box-shadow:0 0 10px rgba(88,166,255,.4)}
.timeline-content{background:#161b22;border:1px solid #30363d;border-radius:12px;padding:20px;transition:all .3s}
.timeline-content:hover{border-color:#58a6ff;box-shadow:0 4px 20px rgba(88,166,255,.1);transform:translateX(4px)}
.timeline-date{font-size:.85em;color:#8b949e;margin-bottom:8px}
.timeline-summary{font-size:1.1em;font-weight:600;color:#e6edf3;margin-bottom:6px}
.timeline-prompt{font-size:.95em;line-height:1.6;color:#b0b8c1;margin-bottom:10px}
.timeline-tags{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.tag{display:inline-block;background:rgba(188,140,255,.15);color:#bc8cff;padding:2px 10px;border-radius:20px;font-size:.8em}
.timeline-files{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.file-tag{display:inline-block;background:#1f2937;color:#7ee787;padding:2px 10px;border-radius:20px;font-size:.8em;font-family:'SF Mono',monospace}
.timeline-suggestion{margin-top:10px;padding:8px 12px;background:rgba(240,136,62,.1);border-left:3px solid #f0883e;border-radius:0 8px 8px 0;font-size:.85em;color:#f0883e}
.timeline-commit{margin-top:8px;font-size:.85em;color:#bc8cff;font-family:'SF Mono',monospace}
.empty-state{text-align:center;padding:60px 20px;color:#8b949e}
.empty-state .emoji{font-size:3em;margin-bottom:16px}
.stat-row{max-width:700px;margin:0 auto 30px;display:flex;gap:12px;justify-content:center}
.stat-pill{padding:6px 16px;border-radius:20px;background:#161b22;border:1px solid #30363d;font-size:.85em;color:#8b949e}
.stat-pill strong{color:#c9d1d9}
</style></head><body>
<div class="header"><h1>${t('timeline.title')}</h1><p>${t('timeline.subtitle')}</p></div>
<div class="stat-row">
    <span class="stat-pill">📝 <strong>${records.length}</strong> ${t('timeline.records')}</span>
</div>
<div class="toolbar">
    <input type="text" id="searchInput" placeholder="${t('timeline.searchPlaceholder')}" oninput="filterTimeline()">
</div>
<div class="timeline" id="timeline">
    ${records.length > 0 ? recordsHtml : `<div class="empty-state"><div class="emoji">📝</div><p>${t('timeline.empty')}</p></div>`}
</div>
<script>
function filterTimeline(){
    const q=document.getElementById('searchInput').value.toLowerCase();
    document.querySelectorAll('.timeline-item').forEach(item=>{
        item.style.display=item.textContent.toLowerCase().includes(q)?'':'none';
    });
}
</script></body></html>`;
}

function escapeHtml(text: string): string {
    return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

export function deactivate() {}
