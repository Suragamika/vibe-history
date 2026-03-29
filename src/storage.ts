import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from './uuid';

export interface VibeRecord {
    id: string;
    timestamp: string;
    prompt: string;
    summary?: string;
    filesChanged: string[];
    gitCommitHash?: string;
    tags: string[];
    category?: string;
    suggestion?: string;
}

export interface NewRecord {
    prompt: string;
    filesChanged: string[];
    tags: string[];
    gitCommitHash?: string;
    summary?: string;
    category?: string;
    suggestion?: string;
}

export class VibeStorage {
    private storageDir: string;
    private dataFile: string;

    constructor(workspaceRoot?: string) {
        if (workspaceRoot) {
            this.storageDir = path.join(workspaceRoot, '.vibe_history');
        } else {
            this.storageDir = path.join(
                process.env.HOME || process.env.USERPROFILE || '.',
                '.vibe_history_global'
            );
        }
        this.dataFile = path.join(this.storageDir, 'history.json');
        this.ensureStorageDir();
    }

    private ensureStorageDir(): void {
        if (!fs.existsSync(this.storageDir)) {
            fs.mkdirSync(this.storageDir, { recursive: true });
        }

        // Add .gitignore to keep the directory but ignore data
        const gitignorePath = path.join(this.storageDir, '.gitignore');
        if (!fs.existsSync(gitignorePath)) {
            fs.writeFileSync(gitignorePath, '# Vibe History data\n# Include this file in version control, but not the data\nhistory.json\n');
        }
    }

    async addRecord(newRecord: NewRecord): Promise<VibeRecord> {
        const records = await this.getAllRecords();

        const record: VibeRecord = {
            id: uuidv4(),
            timestamp: new Date().toISOString(),
            prompt: newRecord.prompt,
            summary: newRecord.summary,
            filesChanged: newRecord.filesChanged,
            gitCommitHash: newRecord.gitCommitHash,
            tags: newRecord.tags,
            category: newRecord.category,
            suggestion: newRecord.suggestion,
        };

        records.unshift(record); // newest first
        await this.saveRecords(records);
        return record;
    }

    async getAllRecords(): Promise<VibeRecord[]> {
        try {
            if (!fs.existsSync(this.dataFile)) {
                return [];
            }
            const data = fs.readFileSync(this.dataFile, 'utf-8');
            return JSON.parse(data);
        } catch {
            return [];
        }
    }

    async searchRecords(query: string): Promise<VibeRecord[]> {
        const records = await this.getAllRecords();
        const lowerQuery = query.toLowerCase();
        return records.filter(r =>
            r.prompt.toLowerCase().includes(lowerQuery) ||
            (r.summary || '').toLowerCase().includes(lowerQuery) ||
            r.filesChanged.some(f => f.toLowerCase().includes(lowerQuery)) ||
            r.tags.some(t => t.toLowerCase().includes(lowerQuery))
        );
    }

    async deleteRecord(id: string): Promise<void> {
        const records = await this.getAllRecords();
        const filtered = records.filter(r => r.id !== id);
        await this.saveRecords(filtered);
    }

    async getRecordCount(): Promise<number> {
        const records = await this.getAllRecords();
        return records.length;
    }

    /**
     * Update an existing record (e.g., backfill AI analysis or bind git commit)
     */
    async updateRecord(id: string, updates: Partial<VibeRecord>): Promise<void> {
        const records = await this.getAllRecords();
        const idx = records.findIndex(r => r.id === id);
        if (idx >= 0) {
            records[idx] = { ...records[idx], ...updates };
            await this.saveRecords(records);
        }
    }

    /**
     * Get statistics for dashboard
     */
    async getStats(): Promise<{
        total: number;
        categories: Record<string, number>;
        thisWeek: number;
        today: number;
        topFiles: { file: string; count: number }[];
        weeklyTrend: { day: string; count: number }[];
    }> {
        const records = await this.getAllRecords();
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekStart = new Date(todayStart.getTime() - 6 * 86400000);

        // Category distribution
        const categories: Record<string, number> = {};
        records.forEach(r => {
            const cat = r.category || 'other';
            categories[cat] = (categories[cat] || 0) + 1;
        });

        // Time-based counts
        const today = records.filter(r => new Date(r.timestamp) >= todayStart).length;
        const thisWeek = records.filter(r => new Date(r.timestamp) >= weekStart).length;

        // Top changed files
        const fileCounts: Record<string, number> = {};
        records.forEach(r => {
            (r.filesChanged || []).forEach(f => {
                fileCounts[f] = (fileCounts[f] || 0) + 1;
            });
        });
        const topFiles = Object.entries(fileCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([file, count]) => ({ file, count }));

        // Weekly trend (last 7 days)
        const weeklyTrend: { day: string; count: number }[] = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(todayStart.getTime() - i * 86400000);
            const nextD = new Date(d.getTime() + 86400000);
            const dayLabel = d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
            const count = records.filter(r => {
                const t = new Date(r.timestamp);
                return t >= d && t < nextD;
            }).length;
            weeklyTrend.push({ day: dayLabel, count });
        }

        return { total: records.length, categories, thisWeek, today, topFiles, weeklyTrend };
    }

    /**
     * Export history as Markdown
     */
    async exportToMarkdown(): Promise<string> {
        const records = await this.getAllRecords();
        const categoryEmoji: Record<string, string> = {
            feature: '✨', bugfix: '🐛', refactor: '♻️',
            style: '🎨', docs: '📝', other: '📦'
        };

        let md = '# 🧠 Vibe History — 意图记录\n\n';
        md += `> 导出时间: ${new Date().toLocaleString('zh-CN')}\n`;
        md += `> 共 ${records.length} 条记录\n\n---\n\n`;

        records.forEach(r => {
            const date = new Date(r.timestamp).toLocaleString('zh-CN');
            const cat = categoryEmoji[r.category || 'other'] || '📦';
            md += `## ${cat} ${r.summary || r.prompt.substring(0, 50)}\n\n`;
            md += `- **时间**: ${date}\n`;
            md += `- **Prompt**: ${r.prompt}\n`;
            if (r.tags?.length) {md += `- **标签**: ${r.tags.join(', ')}\n`;}
            if (r.filesChanged?.length) {md += `- **文件**: ${r.filesChanged.map(f => '`' + f + '`').join(', ')}\n`;}
            if (r.gitCommitHash) {md += `- **Commit**: \`${r.gitCommitHash.substring(0, 7)}\`\n`;}
            if (r.suggestion) {md += `- **💡 建议**: ${r.suggestion}\n`;}
            md += '\n---\n\n';
        });

        return md;
    }

    /**
     * Export history as JSON
     */
    async exportToJSON(): Promise<string> {
        const records = await this.getAllRecords();
        return JSON.stringify({
            exportedAt: new Date().toISOString(),
            version: '0.3.0',
            recordCount: records.length,
            records
        }, null, 2);
    }

    private async saveRecords(records: VibeRecord[]): Promise<void> {
        this.ensureStorageDir();
        fs.writeFileSync(this.dataFile, JSON.stringify(records, null, 2), 'utf-8');
    }

    getStoragePath(): string {
        return this.storageDir;
    }
}

