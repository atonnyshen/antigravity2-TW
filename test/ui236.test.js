'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { parseScanUiOptions } = require('../scripts/dev_tool');

const repo = path.resolve(__dirname, '..');

test('offline UI scan requires an explicit complete version and rejects ambiguous arguments', () => {
    assert.deepEqual(parseScanUiOptions(['--bundle', 'main.js', '--version', '2.36.0']), {
        bundle: 'main.js', version: '2.36.0', updateBaseline: false
    });
    for (const args of [
        ['--bundle', 'main.js'], ['--version', '2.36.0'],
        ['--bundle', '--version', '2.36.0'],
        ['--bundle', 'main.js', '--version', 'unknown'],
        ['--bundle', 'main.js', '--version', '2.36'],
        ['--bundle', 'main.js', '--version', '02.36.0'],
        ['--bundle', 'main.js', '--version', '2.36.0', '--version', '2.35.2'],
        ['--update-baseline', '--update-baseline'], ['--unrecognized']
    ]) assert.throws(() => parseScanUiOptions(args));
});

test('offline scan only parses source and records a reproducible hash without private paths', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-static-ui-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.mkdirSync(path.join(root, 'scripts'));
    fs.mkdirSync(path.join(root, 'dicts'));
    const script = path.join(root, 'scripts', 'dev_tool.js');
    fs.copyFileSync(path.join(repo, 'scripts', 'dev_tool.js'), script);
    fs.writeFileSync(path.join(root, 'dicts', 'sample.json'), JSON.stringify({ 'Network secrets': '网络机密', 'Open Settings': '打开设置' }));
    const raw = 'process.exit(99); React.createElement("button", { title: "Open Settings" }, "Network secrets");';
    const bundle = path.join(root, 'main.js');
    fs.writeFileSync(bundle, raw);
    const args = [script, 'scan-ui', '--bundle', bundle, '--version', '2.36.0', '--update-baseline'];
    const result = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 15000, windowsHide: true });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const baselineFile = path.join(root, 'scripts', 'ui_strings_baseline.json');
    const bytes = fs.readFileSync(baselineFile);
    const baseline = JSON.parse(bytes);
    assert.equal(baseline.version, '2.36.0');
    assert.equal(baseline.count, 2);
    assert.deepEqual(baseline.strings, ['Network secrets', 'Open Settings']);
    const { capturedAt, ...source } = baseline.source;
    assert.match(capturedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    assert.deepEqual(source, {
        kind: 'local-static-bundle', bytes: Buffer.byteLength(raw),
        sha256: crypto.createHash('sha256').update(raw).digest('hex')
    });
    assert.equal(bytes.includes(Buffer.from(root)), false);
    fs.writeFileSync(bundle, 'process.exit(99);');
    const empty = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 15000, windowsHide: true });
    assert.notEqual(empty.status, 0);
    assert.deepEqual(fs.readFileSync(baselineFile), bytes, 'an empty extraction must preserve the last valid baseline');
});

test('v2.36 dictionaries and dynamic rules preserve technical identifiers and attachment names', () => {
    const { JSDOM } = require('jsdom');
    const previousArgv = process.argv;
    process.argv = [...process.argv, '--tw'];
    const { generateJs } = require('../localization_engine');
    process.argv = previousArgv;
    const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
    const win = dom.window;
    try {
        win.setTimeout = () => 0;
        win.eval(generateJs());
        const p = win.document.createElement('div');
        p.innerHTML = '<h2>Network secrets</h2><p>Kept outside your environment and sent only on requests to allowed hosts.</p><span>Permission: escalate_admin</span><span>Project: Settings</span><span>Uploading Settings.log</span><button aria-label="Preview Settings.log">x</button><button aria-label="Reply in thread to Alice">x</button><span>key</span><span>worker</span><span>exit_plan_mode</span><pre>Uploading Settings.log</pre><code>Network secrets</code><span translate="no">Permission: escalate_admin</span>';
        win.document.body.appendChild(p);
        win.__agCnRuntimeStart();
        assert.equal(p.querySelector('h2').textContent, '網路機密資料');
        assert.equal(p.querySelector('p').textContent, '儲存於環境外，僅在向允許的主機發出請求時傳送。');
        assert.deepEqual(Array.from(p.querySelectorAll('span'), e => e.textContent), [
            '權限：escalate_admin', '專案：Settings', '正在上傳 Settings.log',
            'key', 'worker', 'exit_plan_mode', 'Permission: escalate_admin'
        ]);
        assert.equal(p.querySelectorAll('button')[0].getAttribute('aria-label'), '預覽 Settings.log');
        assert.equal(p.querySelectorAll('button')[1].getAttribute('aria-label'), '在討論串中回覆 Alice');
        assert.equal(p.querySelector('pre').textContent, 'Uploading Settings.log');
        assert.equal(p.querySelector('code').textContent, 'Network secrets');
    } finally { win.close(); }
});
