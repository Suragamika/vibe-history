import * as vscode from 'vscode';

type LangKey = 'zh-CN' | 'en' | 'ja';

const translations: Record<LangKey, Record<string, string>> = {
    'zh-CN': {
        // === Extension ===
        'ext.activated': '🧠 Vibe History v0.3 已启动！',
        'ext.recordPrompt.placeholder': '你刚才给 AI 的指令是什么？',
        'ext.recordPrompt.prompt': '🧠 记录你的 Prompt 意图',
        'ext.recordAndCopy.placeholder': '写下你要给 AI 的指令（会自动复制到剪贴板）',
        'ext.recordAndCopy.prompt': '🧠 写 Prompt → 记录 + 复制 → 粘贴到 AI 对话框',
        'ext.recordAndCopy.done': '📋 已复制到剪贴板 & 记录完成！',
        'ext.recorded': '🧠 已记录',
        'ext.vibeCommit.placeholder': '这次改动的 AI 指令是什么？',
        'ext.vibeCommit.prompt': '🧠 Vibe Commit: 记录 Prompt + 自动 Git Commit',
        'ext.vibeCommit.noChanges': '没有检测到文件改动，无法 commit。请先修改一些代码。',
        'ext.vibeCommit.success': '✅ Vibe Commit 成功！',
        'ext.vibeCommit.fail': 'Git commit 失败，但 Prompt 已记录',
        'ext.exported': '已导出到',
        'ext.suggestion': '💡',
        'ext.gotIt': '知道了',

        // === Notifications ===
        'notify.remindRecord': '🧠 记得记录你的 AI Prompt！',
        'notify.record': '记录 Prompt',
        'notify.recordCopy': '记录 & 复制',
        'notify.vibeCommit': 'Vibe Commit',
        'notify.dismiss': '别烦我',

        // === Git ===
        'git.noRepo': '⚠️ 当前项目没有 Git 仓库，Vibe Commit 需要 Git。',
        'git.noRepoStartup': '⚠️ 当前项目没有 Git 仓库。部分功能（Vibe Commit, 文件变更追踪）需要 Git。',
        'git.initBtn': '初始化 Git',
        'git.initSuccess': '✅ Git 仓库已初始化！',
        'git.initSuccessCommit': '✅ Git 仓库已初始化！可以使用 Vibe Commit 了。',
        'git.initFail': '❌ Git 初始化失败，请检查是否安装了 Git',
        'git.later': '稍后再说',
        'git.cancel': '取消',

        // === Welcome ===
        'welcome.message': '🧠 欢迎使用 Vibe History！记录你给 AI 的每一条指令，再也不会忘记代码是怎么写的。',
        'welcome.openSidebar': '打开侧边栏',
        'welcome.configAI': '配置 AI 分析',
        'welcome.learnMore': '了解更多',
        'welcome.detail': '📋 基本用法：写 Prompt → 点「记录 & 复制」→ 粘贴到 AI\n🔗 Vibe Commit：自动 git commit + 写入 Prompt\n🤖 AI 分析：自动总结、分类、打标签、给建议（需 API Key）',

        // === AI Tip ===
        'ai.tip': '💡 你已经记录了好几条 Prompt！启用 AI 可以自动总结、打标签、给优化建议。',
        'ai.configure': '配置 AI',
        'ai.noThanks': '不需要',

        // === Sidebar ===
        'sidebar.title': '🧠 Vibe History',
        'sidebar.subtitle': '记录每一次 AI 对话的意图',
        'sidebar.records': '条记录',
        'sidebar.aiOn': '🤖 AI 分析中',
        'sidebar.aiOnTip': '每次记录 Prompt 后自动：总结、打标签、分类、给建议',
        'sidebar.aiOff': '⚙️ 点击启用 AI →',
        'sidebar.aiOffTip': '点击配置：自动总结 + 打标签 + Prompt优化建议',
        'sidebar.promptPlaceholder': '写下你要给 AI 的指令...\n\n💡 点「记录 & 复制」→ 粘贴到 Cursor/Codex',
        'sidebar.record': '✨ 记录',
        'sidebar.recordCopy': '📋 记录 & 复制',
        'sidebar.commit': '🔗 Commit',
        'sidebar.searchPlaceholder': '🔍 搜索历史...',
        'sidebar.empty': '还没有记录',
        'sidebar.emptyHint': '在上方输入你的第一条 AI 指令',
        'sidebar.shortcut': '快速记录',
        'sidebar.delete': '删除',

        // === Timeline ===
        'timeline.title': '🧠 Vibe History',
        'timeline.subtitle': '你的意图时间线 — 每一行代码背后的故事',
        'timeline.records': '条记录',
        'timeline.searchPlaceholder': '🔍 搜索 Prompt 关键词...',
        'timeline.empty': '还没有记录任何 Prompt',

        // === Dashboard ===
        'dashboard.title': '📊 Vibe Dashboard',
        'dashboard.subtitle': '你的 AI 编程行为洞察',
        'dashboard.totalRecords': '📝 总记录数',
        'dashboard.today': '今日',
        'dashboard.thisWeek': '本周',
        'dashboard.weeklyTrend': '📈 本周趋势',
        'dashboard.categoryDist': '🏷️ 类型分布',
        'dashboard.enableAI': '启用 AI 分析后可以看到类型分布',
        'dashboard.topFiles': '📁 最活跃的文件',
        'dashboard.noFiles': '还没有文件记录',
        'dashboard.times': '次',
        'dashboard.insight.bugfix': '也许该考虑重构了！',
        'dashboard.insight.default': '保持这个节奏！',

        // === Categories ===
        'cat.feature': '新功能',
        'cat.bugfix': '修复 Bug',
        'cat.refactor': '重构',
        'cat.style': '样式',
        'cat.docs': '文档',
        'cat.other': '其它',

        // === AI Service ===
        'aiService.analyzing': '🧠 AI 正在分析你的 Prompt...',
        'aiService.selectProvider': '选择 AI 服务商',
        'aiService.deepseek': '便宜好用，推荐',
        'aiService.openai': 'GPT 系列',
        'aiService.anthropic': 'Claude 系列',
        'aiService.custom': 'OpenAI 兼容的 API',
        'aiService.enterApiKey': '输入你的 API Key',
        'aiService.apiKeyPrompt': '请输入 API Key',
        'aiService.selectModel': '选择模型',
        'aiService.defaultModel': '直接回车使用默认',
        'aiService.noDefault': '无默认值，请输入',
        'aiService.enterBaseUrl': '输入 API Base URL（必须是 OpenAI 兼容格式）',
        'aiService.configured': '✅ AI 已配置！',
        'aiService.provider': '服务商',
        'aiService.model': '模型',
        'aiService.configBaseUrl': '请配置 AI Base URL',
        'aiService.error': 'AI 分析失败',

        // === Export ===
        'export.title': '🧠 Vibe History — 意图记录',
        'export.time': '导出时间',
        'export.count': '条记录',
        'export.fieldTime': '时间',
        'export.fieldPrompt': 'Prompt',
        'export.fieldTags': '标签',
        'export.fieldFiles': '文件',
        'export.fieldCommit': 'Commit',
        'export.fieldSuggestion': '💡 建议',
    },

    'en': {
        'ext.activated': '🧠 Vibe History v0.3 is now active!',
        'ext.recordPrompt.placeholder': 'What was your AI instruction?',
        'ext.recordPrompt.prompt': '🧠 Record your Prompt intent',
        'ext.recordAndCopy.placeholder': 'Write your AI instruction (will copy to clipboard)',
        'ext.recordAndCopy.prompt': '🧠 Write Prompt → Record + Copy → Paste to AI',
        'ext.recordAndCopy.done': '📋 Copied to clipboard & recorded!',
        'ext.recorded': '🧠 Recorded',
        'ext.vibeCommit.placeholder': 'What AI instruction led to this change?',
        'ext.vibeCommit.prompt': '🧠 Vibe Commit: Record Prompt + Auto Git Commit',
        'ext.vibeCommit.noChanges': 'No file changes detected. Please modify some code first.',
        'ext.vibeCommit.success': '✅ Vibe Commit succeeded!',
        'ext.vibeCommit.fail': 'Git commit failed, but Prompt was recorded',
        'ext.exported': 'Exported to',
        'ext.suggestion': '💡',
        'ext.gotIt': 'Got it',

        'notify.remindRecord': '🧠 Remember to record your AI Prompt!',
        'notify.record': 'Record Prompt',
        'notify.recordCopy': 'Record & Copy',
        'notify.vibeCommit': 'Vibe Commit',
        'notify.dismiss': 'Don\'t remind me',

        'git.noRepo': '⚠️ No Git repository found. Vibe Commit requires Git.',
        'git.noRepoStartup': '⚠️ No Git repository detected. Some features (Vibe Commit, change tracking) require Git.',
        'git.initBtn': 'Initialize Git',
        'git.initSuccess': '✅ Git repository initialized!',
        'git.initSuccessCommit': '✅ Git initialized! You can now use Vibe Commit.',
        'git.initFail': '❌ Git initialization failed. Please install Git: https://git-scm.com',
        'git.later': 'Later',
        'git.cancel': 'Cancel',

        'welcome.message': '🧠 Welcome to Vibe History! Record every AI instruction, never forget why you wrote that code.',
        'welcome.openSidebar': 'Open Sidebar',
        'welcome.configAI': 'Configure AI',
        'welcome.learnMore': 'Learn More',
        'welcome.detail': '📋 Basic: Write Prompt → "Record & Copy" → Paste to AI\n🔗 Vibe Commit: auto git commit with Prompt in message\n🤖 AI Analysis: auto-summary, tags, suggestions (needs API Key)',

        'ai.tip': '💡 You\'ve recorded several Prompts! Enable AI for auto-summaries, tags, and optimization suggestions.',
        'ai.configure': 'Configure AI',
        'ai.noThanks': 'No thanks',

        'sidebar.title': '🧠 Vibe History',
        'sidebar.subtitle': 'Record the intent behind every AI conversation',
        'sidebar.records': 'records',
        'sidebar.aiOn': '🤖 AI Active',
        'sidebar.aiOnTip': 'After each Prompt: auto-summary, tags, classification, suggestions',
        'sidebar.aiOff': '⚙️ Enable AI →',
        'sidebar.aiOffTip': 'Click to configure: auto-summary + tags + Prompt optimization',
        'sidebar.promptPlaceholder': 'Write your AI instruction here...\n\n💡 Click "Record & Copy" → Paste to Cursor/Codex',
        'sidebar.record': '✨ Record',
        'sidebar.recordCopy': '📋 Record & Copy',
        'sidebar.commit': '🔗 Commit',
        'sidebar.searchPlaceholder': '🔍 Search history...',
        'sidebar.empty': 'No records yet',
        'sidebar.emptyHint': 'Enter your first AI instruction above',
        'sidebar.shortcut': 'Quick record',
        'sidebar.delete': 'Delete',

        'timeline.title': '🧠 Vibe History',
        'timeline.subtitle': 'Your intent timeline — the story behind every line of code',
        'timeline.records': 'records',
        'timeline.searchPlaceholder': '🔍 Search Prompt keywords...',
        'timeline.empty': 'No Prompts recorded yet',

        'dashboard.title': '📊 Vibe Dashboard',
        'dashboard.subtitle': 'Your AI coding behavior insights',
        'dashboard.totalRecords': '📝 Total Records',
        'dashboard.today': 'Today',
        'dashboard.thisWeek': 'This Week',
        'dashboard.weeklyTrend': '📈 Weekly Trend',
        'dashboard.categoryDist': '🏷️ Category Distribution',
        'dashboard.enableAI': 'Enable AI analysis to see category distribution',
        'dashboard.topFiles': '📁 Most Active Files',
        'dashboard.noFiles': 'No file records yet',
        'dashboard.times': 'times',
        'dashboard.insight.bugfix': 'Maybe it\'s time to refactor!',
        'dashboard.insight.default': 'Keep up the pace!',

        'cat.feature': 'Feature',
        'cat.bugfix': 'Bug Fix',
        'cat.refactor': 'Refactor',
        'cat.style': 'Style',
        'cat.docs': 'Docs',
        'cat.other': 'Other',

        'aiService.analyzing': '🧠 AI is analyzing your Prompt...',
        'aiService.selectProvider': 'Select AI Provider',
        'aiService.deepseek': 'Affordable & great, recommended',
        'aiService.openai': 'GPT series',
        'aiService.anthropic': 'Claude series',
        'aiService.custom': 'OpenAI-compatible API',
        'aiService.enterApiKey': 'Enter your API Key',
        'aiService.apiKeyPrompt': 'Enter API Key for',
        'aiService.selectModel': 'Select model',
        'aiService.defaultModel': 'Press Enter for default',
        'aiService.noDefault': 'No default, please enter',
        'aiService.enterBaseUrl': 'Enter API Base URL (must be OpenAI-compatible)',
        'aiService.configured': '✅ AI configured!',
        'aiService.provider': 'Provider',
        'aiService.model': 'Model',
        'aiService.configBaseUrl': 'Please configure AI Base URL',
        'aiService.error': 'AI analysis failed',

        'export.title': '🧠 Vibe History — Intent Records',
        'export.time': 'Exported at',
        'export.count': 'records',
        'export.fieldTime': 'Time',
        'export.fieldPrompt': 'Prompt',
        'export.fieldTags': 'Tags',
        'export.fieldFiles': 'Files',
        'export.fieldCommit': 'Commit',
        'export.fieldSuggestion': '💡 Suggestion',
    },

    'ja': {
        'ext.activated': '🧠 Vibe History v0.3 が有効になりました！',
        'ext.recordPrompt.placeholder': 'AIへの指示は何でしたか？',
        'ext.recordPrompt.prompt': '🧠 Promptの意図を記録',
        'ext.recordAndCopy.placeholder': 'AIへの指示を入力（クリップボードにコピーします）',
        'ext.recordAndCopy.prompt': '🧠 Prompt入力 → 記録+コピー → AIに貼り付け',
        'ext.recordAndCopy.done': '📋 クリップボードにコピー＆記録完了！',
        'ext.recorded': '🧠 記録しました',
        'ext.vibeCommit.placeholder': 'この変更のAI指示は何でしたか？',
        'ext.vibeCommit.prompt': '🧠 Vibe Commit: Prompt記録 + 自動 Git Commit',
        'ext.vibeCommit.noChanges': 'ファイルの変更が検出されません。先にコードを変更してください。',
        'ext.vibeCommit.success': '✅ Vibe Commit 成功！',
        'ext.vibeCommit.fail': 'Git commitは失敗しましたが、Promptは記録されました',
        'ext.exported': 'エクスポート先',
        'ext.suggestion': '💡',
        'ext.gotIt': '了解',

        'notify.remindRecord': '🧠 AI Promptを記録しましょう！',
        'notify.record': 'Promptを記録',
        'notify.recordCopy': '記録&コピー',
        'notify.vibeCommit': 'Vibe Commit',
        'notify.dismiss': '通知オフ',

        'git.noRepo': '⚠️ Gitリポジトリがありません。Vibe CommitにはGitが必要です。',
        'git.noRepoStartup': '⚠️ Gitリポジトリが検出されません。一部の機能にはGitが必要です。',
        'git.initBtn': 'Git初期化',
        'git.initSuccess': '✅ Gitリポジトリを初期化しました！',
        'git.initSuccessCommit': '✅ Git初期化完了！Vibe Commitが使用できます。',
        'git.initFail': '❌ Git初期化に失敗しました。Gitがインストールされているか確認してください',
        'git.later': '後で',
        'git.cancel': 'キャンセル',

        'welcome.message': '🧠 Vibe Historyへようこそ！AIへの指示を全て記録し、コードの意図を忘れません。',
        'welcome.openSidebar': 'サイドバーを開く',
        'welcome.configAI': 'AI設定',
        'welcome.learnMore': '詳細',
        'welcome.detail': '📋 基本：Prompt入力 →「記録&コピー」→ AIに貼り付け\n🔗 Vibe Commit：自動git commit + Promptをメッセージに\n🤖 AI分析：自動要約、タグ、改善提案（API Key必要）',

        'ai.tip': '💡 Promptを何件か記録しました！AI分析で自動要約、タグ、改善提案が利用できます。',
        'ai.configure': 'AI設定',
        'ai.noThanks': '不要',

        'sidebar.title': '🧠 Vibe History',
        'sidebar.subtitle': 'AI対話の意図を記録する',
        'sidebar.records': '件の記録',
        'sidebar.aiOn': '🤖 AI分析中',
        'sidebar.aiOnTip': 'Prompt記録後に自動：要約、タグ、分類、提案',
        'sidebar.aiOff': '⚙️ AI有効化 →',
        'sidebar.aiOffTip': 'クリックして設定：自動要約+タグ+Prompt改善提案',
        'sidebar.promptPlaceholder': 'AIへの指示を入力...\n\n💡「記録&コピー」→ Cursor/Codexに貼り付け',
        'sidebar.record': '✨ 記録',
        'sidebar.recordCopy': '📋 記録&コピー',
        'sidebar.commit': '🔗 Commit',
        'sidebar.searchPlaceholder': '🔍 履歴を検索...',
        'sidebar.empty': 'まだ記録がありません',
        'sidebar.emptyHint': '上のボックスで最初のAI指示を入力しましょう',
        'sidebar.shortcut': 'クイック記録',
        'sidebar.delete': '削除',

        'timeline.title': '🧠 Vibe History',
        'timeline.subtitle': '意図のタイムライン — コードの背後にあるストーリー',
        'timeline.records': '件の記録',
        'timeline.searchPlaceholder': '🔍 Promptキーワードを検索...',
        'timeline.empty': 'まだPromptが記録されていません',

        'dashboard.title': '📊 Vibe Dashboard',
        'dashboard.subtitle': 'AIコーディング行動の分析',
        'dashboard.totalRecords': '📝 総記録数',
        'dashboard.today': '今日',
        'dashboard.thisWeek': '今週',
        'dashboard.weeklyTrend': '📈 週間トレンド',
        'dashboard.categoryDist': '🏷️ カテゴリ分布',
        'dashboard.enableAI': 'AI分析を有効にするとカテゴリ分布が表示されます',
        'dashboard.topFiles': '📁 最も活発なファイル',
        'dashboard.noFiles': 'ファイル記録がまだありません',
        'dashboard.times': '回',
        'dashboard.insight.bugfix': 'リファクタリングの時期かもしれません！',
        'dashboard.insight.default': 'このペースを維持しましょう！',

        'cat.feature': '新機能',
        'cat.bugfix': 'バグ修正',
        'cat.refactor': 'リファクタリング',
        'cat.style': 'スタイル',
        'cat.docs': 'ドキュメント',
        'cat.other': 'その他',

        'aiService.analyzing': '🧠 AIがPromptを分析中...',
        'aiService.selectProvider': 'AIプロバイダーを選択',
        'aiService.deepseek': '安くて高性能、おすすめ',
        'aiService.openai': 'GPTシリーズ',
        'aiService.anthropic': 'Claudeシリーズ',
        'aiService.custom': 'OpenAI互換API',
        'aiService.enterApiKey': 'API Keyを入力',
        'aiService.apiKeyPrompt': 'のAPI Keyを入力',
        'aiService.selectModel': 'モデルを選択',
        'aiService.defaultModel': 'Enterでデフォルトを使用',
        'aiService.noDefault': 'デフォルトなし、入力してください',
        'aiService.enterBaseUrl': 'API Base URLを入力（OpenAI互換形式）',
        'aiService.configured': '✅ AI設定完了！',
        'aiService.provider': 'プロバイダー',
        'aiService.model': 'モデル',
        'aiService.configBaseUrl': 'AI Base URLを設定してください',
        'aiService.error': 'AI分析に失敗しました',

        'export.title': '🧠 Vibe History — 意図記録',
        'export.time': 'エクスポート日時',
        'export.count': '件の記録',
        'export.fieldTime': '日時',
        'export.fieldPrompt': 'Prompt',
        'export.fieldTags': 'タグ',
        'export.fieldFiles': 'ファイル',
        'export.fieldCommit': 'Commit',
        'export.fieldSuggestion': '💡 提案',
    }
};

let currentLang: LangKey = 'en';

/**
 * Initialize i18n based on VS Code language setting.
 * Call this once during activation.
 */
export function initI18n(): void {
    const vscodeLang = vscode.env.language;
    if (vscodeLang.startsWith('zh')) {
        currentLang = 'zh-CN';
    } else if (vscodeLang.startsWith('ja')) {
        currentLang = 'ja';
    } else {
        currentLang = 'en';
    }
}

/**
 * Get a translated string by key.
 * Falls back to English if the key is missing.
 */
export function t(key: string): string {
    return translations[currentLang]?.[key]
        || translations['en']?.[key]
        || key;
}

/**
 * Get the current language code
 */
export function getLang(): LangKey {
    return currentLang;
}
