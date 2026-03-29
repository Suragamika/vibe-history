import * as vscode from 'vscode';
import * as path from 'path';

export class GitHelper {

    /**
     * Check if the workspace has a git repository
     */
    async isGitRepo(): Promise<boolean> {
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {return false;}

        return new Promise((resolve) => {
            const { exec } = require('child_process');
            exec('git rev-parse --is-inside-work-tree', { cwd: workspaceRoot }, (error: any) => {
                resolve(!error);
            });
        });
    }

    /**
     * Initialize a git repository in the workspace
     */
    async initGitRepo(): Promise<boolean> {
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {return false;}

        return new Promise((resolve) => {
            const { exec } = require('child_process');
            exec('git init', { cwd: workspaceRoot }, (error: any) => {
                resolve(!error);
            });
        });
    }
    
    /**
     * Get the list of changed files (staged + unstaged) in the current workspace
     */
    async getChangedFiles(): Promise<string[]> {
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
            return [];
        }

        try {
            const gitExtension = vscode.extensions.getExtension('vscode.git');
            if (!gitExtension) {
                return await this.getChangedFilesViaCommand(workspaceRoot);
            }

            const git = gitExtension.isActive
                ? gitExtension.exports
                : await gitExtension.activate();

            const api = git.getAPI(1);
            if (!api || api.repositories.length === 0) {
                return await this.getChangedFilesViaCommand(workspaceRoot);
            }

            const repo = api.repositories[0];
            const changes: string[] = [];

            for (const change of repo.state.indexChanges) {
                const relativePath = path.relative(workspaceRoot, change.uri.fsPath);
                changes.push(relativePath);
            }

            for (const change of repo.state.workingTreeChanges) {
                const relativePath = path.relative(workspaceRoot, change.uri.fsPath);
                if (!changes.includes(relativePath)) {
                    changes.push(relativePath);
                }
            }

            return changes;
        } catch (error) {
            console.error('Vibe History: Error getting changed files:', error);
            return [];
        }
    }

    private async getChangedFilesViaCommand(workspaceRoot: string): Promise<string[]> {
        return new Promise((resolve) => {
            const { exec } = require('child_process');
            exec(
                'git diff --name-only HEAD 2>/dev/null || git diff --name-only --cached 2>/dev/null',
                { cwd: workspaceRoot },
                (error: any, stdout: string) => {
                    if (error || !stdout) {
                        resolve([]);
                        return;
                    }
                    const files = stdout.trim().split('\n').filter(f => f.length > 0);
                    resolve(files);
                }
            );
        });
    }

    /**
     * Get the latest commit hash
     */
    async getLatestCommitHash(): Promise<string | undefined> {
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
            return undefined;
        }

        return new Promise((resolve) => {
            const { exec } = require('child_process');
            exec(
                'git rev-parse HEAD 2>/dev/null',
                { cwd: workspaceRoot },
                (error: any, stdout: string) => {
                    if (error || !stdout) {
                        resolve(undefined);
                        return;
                    }
                    resolve(stdout.trim());
                }
            );
        });
    }

    /**
     * Commit with prompt embedded in the commit message
     * Format:
     *   <summary or prompt snippet>
     *
     *   🧠 Vibe History
     *   Prompt: <full prompt>
     */
    async commitWithPrompt(prompt: string, summary?: string): Promise<string | undefined> {
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {return undefined;}

        const title = summary || prompt.substring(0, 72);
        const messageBody = `${title}\n\n🧠 Vibe History\nPrompt: ${prompt}`;

        // Escape double quotes and backticks for shell
        const safeMsg = messageBody.replace(/"/g, '\\"').replace(/`/g, '\\`');

        return new Promise((resolve) => {
            const { exec } = require('child_process');
            // Stage all + commit
            exec(
                `git add -A && git commit -m "${safeMsg}"`,
                { cwd: workspaceRoot },
                (error: any, stdout: string) => {
                    if (error) {
                        console.error('Vibe History: Git commit failed:', error);
                        resolve(undefined);
                        return;
                    }
                    // Extract commit hash from output
                    const hashMatch = stdout.match(/\[[\w/-]+ ([a-f0-9]+)\]/);
                    resolve(hashMatch ? hashMatch[1] : undefined);
                }
            );
        });
    }
}

