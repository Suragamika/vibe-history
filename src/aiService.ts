import * as vscode from 'vscode';
import * as https from 'https';
import * as http from 'http';
import { t } from './i18n';

/**
 * AI analysis result for a prompt
 */
export interface AIAnalysis {
    summary: string;        // One-line summary of intent
    tags: string[];         // Auto-generated tags
    suggestion?: string;    // Prompt optimization suggestion
    category: string;       // feature | bugfix | refactor | style | docs | other
}

/**
 * Provider configuration presets
 */
const PROVIDER_PRESETS: Record<string, { baseUrl: string; model: string }> = {
    deepseek: {
        baseUrl: 'https://api.deepseek.com',
        model: 'deepseek-chat'
    },
    openai: {
        baseUrl: 'https://api.openai.com',
        model: 'gpt-4o-mini'
    },
    anthropic: {
        baseUrl: 'https://api.anthropic.com',
        model: 'claude-3-5-haiku-20241022'
    }
};

const SYSTEM_PROMPT = `你是一个代码意图分析助手。用户会给你一条他们给 AI 编程助手的 Prompt。请分析这条 Prompt 并返回 JSON：

{
  "summary": "一句话概括核心意图（不超过20个字）",
  "tags": ["标签1", "标签2"],
  "category": "feature 或 bugfix 或 refactor 或 style 或 docs 或 other",
  "suggestion": "如果 Prompt 可以改进，给出优化建议；如果已经很好，返回 null"
}

规则：
- summary 要简洁精准，像 git commit message
- tags 最多3个，用中文
- category 必须是以上6个之一
- suggestion 要具体可操作，如果 prompt 已经很好就返回 null
- 只返回 JSON，不要其它文字`;

export class AIService {

    /**
     * Check if AI is enabled and configured
     */
    static isEnabled(): boolean {
        const config = vscode.workspace.getConfiguration('vibeHistory.ai');
        return config.get<boolean>('enabled', false) && !!config.get<string>('apiKey', '');
    }

    /**
     * Analyze a prompt using the configured AI provider
     */
    static async analyzePrompt(prompt: string): Promise<AIAnalysis | null> {
        if (!this.isEnabled()) {
            return null;
        }

        const config = vscode.workspace.getConfiguration('vibeHistory.ai');
        const provider = config.get<string>('provider', 'deepseek');
        const apiKey = config.get<string>('apiKey', '');
        const customBaseUrl = config.get<string>('baseUrl', '');
        const customModel = config.get<string>('model', '');

        if (!apiKey) {
            return null;
        }

        // Determine base URL and model
        const preset = PROVIDER_PRESETS[provider];
        const baseUrl = customBaseUrl || preset?.baseUrl || '';
        const model = customModel || preset?.model || '';

        if (!baseUrl) {
            vscode.window.showWarningMessage(`Vibe History: ${t('aiService.configBaseUrl')}`);
            return null;
        }

        try {
            // Anthropic uses a different API format
            if (provider === 'anthropic') {
                return await this.callAnthropicAPI(baseUrl, apiKey, model, prompt);
            }
            return await this.callOpenAICompatibleAPI(baseUrl, apiKey, model, prompt);
        } catch (error: any) {
            console.error('Vibe History AI Error:', error);
            vscode.window.showWarningMessage(`${t('aiService.error')}: ${error.message || 'Unknown'}`);
            return null;
        }
    }

    /**
     * Call OpenAI-compatible API (DeepSeek, OpenAI, custom)
     */
    private static async callOpenAICompatibleAPI(
        baseUrl: string, apiKey: string, model: string, prompt: string
    ): Promise<AIAnalysis | null> {
        const url = `${baseUrl}/v1/chat/completions`;
        const body = JSON.stringify({
            model: model,
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: prompt }
            ],
            temperature: 0.3,
            max_tokens: 500
        });

        const responseText = await this.httpPost(url, body, {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        });

        const response = JSON.parse(responseText);
        const content = response.choices?.[0]?.message?.content || '';
        return this.parseAIResponse(content);
    }

    /**
     * Call Anthropic API
     */
    private static async callAnthropicAPI(
        baseUrl: string, apiKey: string, model: string, prompt: string
    ): Promise<AIAnalysis | null> {
        const url = `${baseUrl}/v1/messages`;
        const body = JSON.stringify({
            model: model,
            max_tokens: 500,
            system: SYSTEM_PROMPT,
            messages: [
                { role: 'user', content: prompt }
            ]
        });

        const responseText = await this.httpPost(url, body, {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01'
        });

        const response = JSON.parse(responseText);
        const content = response.content?.[0]?.text || '';
        return this.parseAIResponse(content);
    }

    /**
     * Parse AI response JSON
     */
    private static parseAIResponse(content: string): AIAnalysis | null {
        try {
            // Extract JSON from response (handle markdown code blocks)
            let jsonStr = content;
            const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (jsonMatch) {
                jsonStr = jsonMatch[1];
            }
            // Also try to find raw JSON
            const braceMatch = jsonStr.match(/\{[\s\S]*\}/);
            if (braceMatch) {
                jsonStr = braceMatch[0];
            }

            const parsed = JSON.parse(jsonStr.trim());
            return {
                summary: parsed.summary || '',
                tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 3) : [],
                category: parsed.category || 'other',
                suggestion: parsed.suggestion || undefined
            };
        } catch {
            console.error('Vibe History: Failed to parse AI response:', content);
            return null;
        }
    }

    /**
     * Simple HTTPS POST request
     */
    private static httpPost(url: string, body: string, headers: Record<string, string>): Promise<string> {
        return new Promise((resolve, reject) => {
            const parsedUrl = new URL(url);
            const options = {
                hostname: parsedUrl.hostname,
                port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
                path: parsedUrl.pathname,
                method: 'POST',
                headers: {
                    ...headers,
                    'Content-Length': Buffer.byteLength(body)
                }
            };

            const client = parsedUrl.protocol === 'https:' ? https : http;
            const req = client.request(options, (res) => {
                let data = '';
                res.on('data', (chunk: Buffer) => { data += chunk.toString(); });
                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                        resolve(data);
                    } else {
                        reject(new Error(`API 返回错误 ${res.statusCode}: ${data.substring(0, 200)}`));
                    }
                });
            });

            req.on('error', reject);
            req.setTimeout(30000, () => {
                req.destroy();
                reject(new Error('API 请求超时（30秒）'));
            });
            req.write(body);
            req.end();
        });
    }

    /**
     * Quick configure AI via interactive prompts
     */
    static async interactiveConfigure(): Promise<boolean> {
        const provider = await vscode.window.showQuickPick(
            [
                { label: '🐋 DeepSeek', description: t('aiService.deepseek'), value: 'deepseek' },
                { label: '🤖 OpenAI', description: t('aiService.openai'), value: 'openai' },
                { label: '🧠 Anthropic', description: t('aiService.anthropic'), value: 'anthropic' },
                { label: '⚙️ Custom', description: t('aiService.custom'), value: 'custom' }
            ],
            { placeHolder: t('aiService.selectProvider') }
        );

        if (!provider) {return false;}

        const apiKey = await vscode.window.showInputBox({
            placeHolder: t('aiService.enterApiKey'),
            prompt: `${t('aiService.apiKeyPrompt')} ${provider.label}`,
            password: true,
            ignoreFocusOut: true
        });

        if (!apiKey) {return false;}

        const preset = PROVIDER_PRESETS[provider.value];
        const defaultModel = preset?.model || '';

        const model = await vscode.window.showInputBox({
            placeHolder: defaultModel || 'model-name',
            prompt: `${t('aiService.selectModel')}（${t('aiService.defaultModel')}: ${defaultModel || t('aiService.noDefault')}）`,
            value: defaultModel,
            ignoreFocusOut: true
        });

        const config = vscode.workspace.getConfiguration('vibeHistory.ai');
        await config.update('provider', provider.value, vscode.ConfigurationTarget.Global);
        await config.update('apiKey', apiKey, vscode.ConfigurationTarget.Global);
        await config.update('enabled', true, vscode.ConfigurationTarget.Global);

        if (model && model !== defaultModel) {
            await config.update('model', model, vscode.ConfigurationTarget.Global);
        } else {
            await config.update('model', '', vscode.ConfigurationTarget.Global);
        }

        if (provider.value === 'custom') {
            const baseUrl = await vscode.window.showInputBox({
                placeHolder: 'https://your-api.com',
                prompt: t('aiService.enterBaseUrl'),
                ignoreFocusOut: true
            });
            if (baseUrl) {
                await config.update('baseUrl', baseUrl, vscode.ConfigurationTarget.Global);
            }
        }

        const finalModel = (model && model !== defaultModel) ? model : defaultModel;
        vscode.window.showInformationMessage(
            `${t('aiService.configured')} ${t('aiService.provider')}: ${provider.label} | ${t('aiService.model')}: ${finalModel}`
        );
        return true;
    }
}

