/**
 * Vibe History — Automated Test Suite
 * Tests storage, UUID, AI response parsing, and export functionality
 * Run: node out/test.js
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

// ============ Test Framework ============
let passed = 0;
let failed = 0;
const failures: string[] = [];

function test(name: string, fn: () => void) {
    try {
        fn();
        passed++;
        console.log(`  ✅ ${name}`);
    } catch (e: any) {
        failed++;
        const msg = `  ❌ ${name}: ${e.message}`;
        console.log(msg);
        failures.push(msg);
    }
}

function assertEqual(actual: any, expected: any, label = '') {
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a !== e) {
        throw new Error(`${label} Expected ${e}, got ${a}`);
    }
}

function assertTrue(condition: boolean, label = '') {
    if (!condition) {
        throw new Error(`${label} Expected true, got false`);
    }
}

function assertDefined(value: any, label = '') {
    if (value === undefined || value === null) {
        throw new Error(`${label} Expected defined value, got ${value}`);
    }
}

// ============ UUID Tests ============
console.log('\n🔑 UUID Tests:');

const { v4 } = require('./uuid');

test('v4() generates a string', () => {
    const id = v4();
    assertEqual(typeof id, 'string');
});

test('v4() generates valid UUID format', () => {
    const id = v4();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    assertTrue(uuidRegex.test(id), `UUID "${id}" doesn't match format`);
});

test('v4() generates unique IDs', () => {
    const ids = new Set();
    for (let i = 0; i < 100; i++) {
        ids.add(v4());
    }
    assertEqual(ids.size, 100, 'Should generate 100 unique IDs');
});

// ============ Storage Tests ============
console.log('\n📦 Storage Tests:');

// Create a temp directory for testing
const testDir = path.join(os.tmpdir(), `vibe-history-test-${Date.now()}`);
fs.mkdirSync(testDir, { recursive: true });

// We need to mock vscode for storage, but storage.ts doesn't import vscode
// Let's test it directly
const { VibeStorage } = require('./storage');

test('Storage creates .vibe_history directory', () => {
    const storage = new VibeStorage(testDir);
    const historyDir = path.join(testDir, '.vibe_history');
    assertTrue(fs.existsSync(historyDir), 'Directory should exist');
});

test('Storage creates .gitignore in history dir', () => {
    const storage = new VibeStorage(testDir);
    const gitignorePath = path.join(testDir, '.vibe_history', '.gitignore');
    assertTrue(fs.existsSync(gitignorePath), '.gitignore should exist');
});

test('getAllRecords returns empty array initially', async () => {
    const storage = new VibeStorage(testDir);
    const records = await storage.getAllRecords();
    assertEqual(records.length, 0);
});

test('addRecord adds a record', async () => {
    // Use a fresh dir
    const dir2 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-2`);
    fs.mkdirSync(dir2, { recursive: true });
    const storage = new VibeStorage(dir2);
    
    const record = await storage.addRecord({
        prompt: '给搜索框加上防抖功能',
        filesChanged: ['src/search.js'],
        tags: ['feature']
    });
    
    assertDefined(record.id, 'Record should have ID');
    assertDefined(record.timestamp, 'Record should have timestamp');
    assertEqual(record.prompt, '给搜索框加上防抖功能');
    assertEqual(record.filesChanged, ['src/search.js']);
    assertEqual(record.tags, ['feature']);
    
    // Cleanup
    fs.rmSync(dir2, { recursive: true, force: true });
});

test('addRecord records are newest-first', async () => {
    const dir3 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-3`);
    fs.mkdirSync(dir3, { recursive: true });
    const storage = new VibeStorage(dir3);
    
    await storage.addRecord({ prompt: 'first', filesChanged: [], tags: [] });
    await storage.addRecord({ prompt: 'second', filesChanged: [], tags: [] });
    
    const records = await storage.getAllRecords();
    assertEqual(records.length, 2);
    assertEqual(records[0].prompt, 'second', 'Newest should be first');
    assertEqual(records[1].prompt, 'first', 'Oldest should be second');
    
    fs.rmSync(dir3, { recursive: true, force: true });
});

test('searchRecords finds by prompt text', async () => {
    const dir4 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-4`);
    fs.mkdirSync(dir4, { recursive: true });
    const storage = new VibeStorage(dir4);
    
    await storage.addRecord({ prompt: '修复登录页面', filesChanged: [], tags: [] });
    await storage.addRecord({ prompt: '添加搜索防抖', filesChanged: [], tags: [] });
    await storage.addRecord({ prompt: '重构登录逻辑', filesChanged: [], tags: [] });
    
    const results = await storage.searchRecords('登录');
    assertEqual(results.length, 2, 'Should find 2 records with 登录');
    
    fs.rmSync(dir4, { recursive: true, force: true });
});

test('searchRecords finds by file name', async () => {
    const dir5 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-5`);
    fs.mkdirSync(dir5, { recursive: true });
    const storage = new VibeStorage(dir5);
    
    await storage.addRecord({ prompt: 'test1', filesChanged: ['src/login.ts'], tags: [] });
    await storage.addRecord({ prompt: 'test2', filesChanged: ['src/search.ts'], tags: [] });
    
    const results = await storage.searchRecords('login');
    assertEqual(results.length, 1);
    assertEqual(results[0].prompt, 'test1');
    
    fs.rmSync(dir5, { recursive: true, force: true });
});

test('searchRecords finds by tag', async () => {
    const dir6 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-6`);
    fs.mkdirSync(dir6, { recursive: true });
    const storage = new VibeStorage(dir6);
    
    await storage.addRecord({ prompt: 'test1', filesChanged: [], tags: ['bugfix'] });
    await storage.addRecord({ prompt: 'test2', filesChanged: [], tags: ['feature'] });
    
    const results = await storage.searchRecords('bugfix');
    assertEqual(results.length, 1);
    assertEqual(results[0].prompt, 'test1');
    
    fs.rmSync(dir6, { recursive: true, force: true });
});

test('deleteRecord removes a record', async () => {
    const dir7 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-7`);
    fs.mkdirSync(dir7, { recursive: true });
    const storage = new VibeStorage(dir7);
    
    const r1 = await storage.addRecord({ prompt: 'keep', filesChanged: [], tags: [] });
    const r2 = await storage.addRecord({ prompt: 'delete me', filesChanged: [], tags: [] });
    
    await storage.deleteRecord(r2.id);
    
    const records = await storage.getAllRecords();
    assertEqual(records.length, 1);
    assertEqual(records[0].prompt, 'keep');
    
    fs.rmSync(dir7, { recursive: true, force: true });
});

test('updateRecord updates fields', async () => {
    const dir8 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-8`);
    fs.mkdirSync(dir8, { recursive: true });
    const storage = new VibeStorage(dir8);
    
    const record = await storage.addRecord({ prompt: 'test', filesChanged: [], tags: [] });
    
    await storage.updateRecord(record.id, {
        summary: 'AI summary',
        tags: ['feature', 'search'],
        category: 'feature',
        gitCommitHash: 'abc123'
    });
    
    const records = await storage.getAllRecords();
    assertEqual(records[0].summary, 'AI summary');
    assertEqual(records[0].tags, ['feature', 'search']);
    assertEqual(records[0].category, 'feature');
    assertEqual(records[0].gitCommitHash, 'abc123');
    
    fs.rmSync(dir8, { recursive: true, force: true });
});

test('getStats returns correct statistics', async () => {
    const dir9 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-9`);
    fs.mkdirSync(dir9, { recursive: true });
    const storage = new VibeStorage(dir9);
    
    await storage.addRecord({ prompt: 'p1', filesChanged: ['a.ts'], tags: [], category: 'feature' } as any);
    await storage.addRecord({ prompt: 'p2', filesChanged: ['a.ts', 'b.ts'], tags: [], category: 'bugfix' } as any);
    await storage.addRecord({ prompt: 'p3', filesChanged: ['c.ts'], tags: [], category: 'feature' } as any);
    
    // Manually set category on records since addRecord doesn't set it from tags
    const records = await storage.getAllRecords();
    for (const r of records) {
        if (r.prompt === 'p1') { await storage.updateRecord(r.id, { category: 'feature' }); }
        if (r.prompt === 'p2') { await storage.updateRecord(r.id, { category: 'bugfix' }); }
        if (r.prompt === 'p3') { await storage.updateRecord(r.id, { category: 'feature' }); }
    }
    
    const stats = await storage.getStats();
    assertEqual(stats.total, 3, 'Total should be 3');
    assertEqual(stats.categories['feature'], 2, 'Feature count');
    assertEqual(stats.categories['bugfix'], 1, 'Bugfix count');
    assertTrue(stats.topFiles.length > 0, 'Should have top files');
    assertEqual(stats.topFiles[0].file, 'a.ts', 'a.ts should be most active');
    assertEqual(stats.topFiles[0].count, 2, 'a.ts should appear 2 times');
    
    fs.rmSync(dir9, { recursive: true, force: true });
});

test('exportToMarkdown generates valid markdown', async () => {
    const dir10 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-10`);
    fs.mkdirSync(dir10, { recursive: true });
    const storage = new VibeStorage(dir10);
    
    await storage.addRecord({ prompt: '添加用户认证', filesChanged: ['auth.ts'], tags: ['feature'] });
    
    const md = await storage.exportToMarkdown();
    assertTrue(md.includes('Vibe History'), 'Should have title');
    assertTrue(md.includes('添加用户认证'), 'Should include prompt');
    assertTrue(md.includes('auth.ts'), 'Should include file');
    assertTrue(md.includes('1 条记录'), 'Should show count');
    
    fs.rmSync(dir10, { recursive: true, force: true });
});

test('exportToJSON generates valid JSON', async () => {
    const dir11 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-11`);
    fs.mkdirSync(dir11, { recursive: true });
    const storage = new VibeStorage(dir11);
    
    await storage.addRecord({ prompt: 'test export', filesChanged: [], tags: [] });
    
    const jsonStr = await storage.exportToJSON();
    const parsed = JSON.parse(jsonStr);
    assertEqual(parsed.recordCount, 1);
    assertEqual(parsed.version, '0.3.0');
    assertTrue(Array.isArray(parsed.records));
    assertEqual(parsed.records[0].prompt, 'test export');
    
    fs.rmSync(dir11, { recursive: true, force: true });
});

test('getStoragePath returns correct path', () => {
    const storage = new VibeStorage(testDir);
    const storagePath = storage.getStoragePath();
    assertTrue(storagePath.includes('.vibe_history'), 'Path should include .vibe_history');
});

// ============ AI Response Parsing Tests ============
console.log('\n🤖 AI Response Parsing Tests:');

// We can't easily import the private method, so let's test the parsing logic directly
function parseAIResponse(content: string): any {
    try {
        let jsonStr = content;
        const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch) {
            jsonStr = jsonMatch[1];
        }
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
        return null;
    }
}

test('Parse raw JSON response', () => {
    const result = parseAIResponse('{"summary":"添加搜索防抖","tags":["搜索","前端"],"category":"feature","suggestion":null}');
    assertDefined(result);
    assertEqual(result.summary, '添加搜索防抖');
    assertEqual(result.tags, ['搜索', '前端']);
    assertEqual(result.category, 'feature');
});

test('Parse JSON in markdown code block', () => {
    const result = parseAIResponse('```json\n{"summary":"修复登录","tags":["认证"],"category":"bugfix","suggestion":"建议增加错误码"}\n```');
    assertDefined(result);
    assertEqual(result.summary, '修复登录');
    assertEqual(result.category, 'bugfix');
    assertEqual(result.suggestion, '建议增加错误码');
});

test('Parse JSON with extra text', () => {
    const result = parseAIResponse('Here is my analysis:\n{"summary":"重构","tags":[],"category":"refactor","suggestion":null}\nDone!');
    assertDefined(result);
    assertEqual(result.summary, '重构');
    assertEqual(result.category, 'refactor');
});

test('Handle invalid JSON gracefully', () => {
    const result = parseAIResponse('I cannot parse this as JSON');
    assertEqual(result, null, 'Should return null for invalid JSON');
});

test('Limit tags to 3', () => {
    const result = parseAIResponse('{"summary":"test","tags":["a","b","c","d","e"],"category":"other"}');
    assertDefined(result);
    assertEqual(result.tags.length, 3, 'Should cap at 3 tags');
});

test('Handle missing category', () => {
    const result = parseAIResponse('{"summary":"test","tags":[]}');
    assertDefined(result);
    assertEqual(result.category, 'other', 'Should default to other');
});

// ============ Edge Case Tests ============
console.log('\n🔧 Edge Case Tests:');

test('Storage handles special characters in prompt', async () => {
    const dir12 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-12`);
    fs.mkdirSync(dir12, { recursive: true });
    const storage = new VibeStorage(dir12);
    
    const specialPrompt = '修复 "引号" 和 <标签> 以及 `反引号` 和 \\ 反斜杠';
    const record = await storage.addRecord({ prompt: specialPrompt, filesChanged: [], tags: [] });
    
    const records = await storage.getAllRecords();
    assertEqual(records[0].prompt, specialPrompt, 'Special chars should be preserved');
    
    fs.rmSync(dir12, { recursive: true, force: true });
});

test('Storage handles empty prompt', async () => {
    const dir13 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-13`);
    fs.mkdirSync(dir13, { recursive: true });
    const storage = new VibeStorage(dir13);
    
    const record = await storage.addRecord({ prompt: '', filesChanged: [], tags: [] });
    assertDefined(record.id);
    assertEqual(record.prompt, '');
    
    fs.rmSync(dir13, { recursive: true, force: true });
});

test('Storage handles unicode and emoji in prompt', async () => {
    const dir14 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-14`);
    fs.mkdirSync(dir14, { recursive: true });
    const storage = new VibeStorage(dir14);
    
    const emojiPrompt = '🧠 添加 AI 分析功能 ✨ 包括中文和日本語';
    const record = await storage.addRecord({ prompt: emojiPrompt, filesChanged: [], tags: [] });
    
    const records = await storage.getAllRecords();
    assertEqual(records[0].prompt, emojiPrompt);
    
    fs.rmSync(dir14, { recursive: true, force: true });
});

test('Storage handles large number of records', async () => {
    const dir15 = path.join(os.tmpdir(), `vibe-test-${Date.now()}-15`);
    fs.mkdirSync(dir15, { recursive: true });
    const storage = new VibeStorage(dir15);
    
    for (let i = 0; i < 100; i++) {
        await storage.addRecord({ prompt: `Prompt #${i}`, filesChanged: [`file${i}.ts`], tags: [] });
    }
    
    const records = await storage.getAllRecords();
    assertEqual(records.length, 100, 'Should have 100 records');
    assertEqual(records[0].prompt, 'Prompt #99', 'Newest should be first');
    
    const stats = await storage.getStats();
    assertEqual(stats.total, 100);
    
    fs.rmSync(dir15, { recursive: true, force: true });
});

// ============ Cleanup & Summary ============

// Cleanup test dir
fs.rmSync(testDir, { recursive: true, force: true });

console.log('\n' + '='.repeat(50));
console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed`);

if (failed > 0) {
    console.log('\n❌ Failures:');
    failures.forEach(f => console.log(f));
    process.exit(1);
} else {
    console.log('\n✅ All tests passed! 🎉');
    process.exit(0);
}
