const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

if (!process.argv.includes('--tw')) process.argv.push('--tw');
const { generateJs } = require('../localization_engine');

function isolatedRuntime(t, html, options = {}) {
    const dom = new JSDOM('<!doctype html><html><body>' + html + '</body></html>', {
        url: options.url || 'https://app.example.invalid/', runScripts: 'outside-only'
    });
    t.after(() => dom.window.close());
    const win = dom.window;
    const source = generateJs();
    const prefix = source.slice(0, source.indexOf('    const observer ='));
    const context = { window: options.subframe ? { top: {}, location: win.location } : win,
        document: win.document, Node: win.Node, console };
    vm.runInNewContext(prefix + '\n globalThis.hooks = { translateNode }; })();', context);
    return { win, doc: win.document, run: () => context.hooks.translateNode(win.document.body) };
}

async function observedRuntime(t, html) {
    const dom = new JSDOM('<!doctype html><html><body>' + html + '</body></html>', { runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    const win = dom.window;
    win.setTimeout = () => 0;
    win.__translationVisits = 0;
    win.eval(generateJs().replace('function translateNode(node, ancestorChecked = false) {', 'function translateNode(node, ancestorChecked = false) { window.__translationVisits++;'));
    await new Promise(resolve => setImmediate(resolve));
    return { win, doc: win.document, settle: () => new Promise(resolve => setImmediate(resolve)) };
}

test('explicit translation opt-outs and code attributes remain untouched while input hints translate', t => {
    const { doc, run } = isolatedRuntime(t,
        '<div translate="no" id="opt" title="Settings" aria-label="Settings"><input id="nested" placeholder="Settings"></div>' +
        '<pre id="code" title="Settings">Settings</pre><input id="hint" placeholder="Settings">');
    doc.getElementById('hint').focus();
    run();
    assert.equal(doc.getElementById('opt').getAttribute('title'), 'Settings');
    assert.equal(doc.getElementById('opt').getAttribute('aria-label'), 'Settings');
    assert.equal(doc.getElementById('nested').getAttribute('placeholder'), 'Settings');
    assert.equal(doc.getElementById('code').getAttribute('title'), 'Settings');
    assert.equal(doc.getElementById('hint').getAttribute('placeholder'), '設定');
});

test('plugin names that collide with UI labels retain their names in sidebar text and accessible labels', t => {
    const { doc, run } = isolatedRuntime(t,
        '<aside><button aria-label="Open the Settings plugin"><span id="name">Settings</span></button>' +
        '<section><h3>Plugins</h3><button><span id="unmarked">Knowledge</span></button>' +
        '<button id="market">Open marketplace</button></section></aside><button id="normal">Settings</button>');
    run();
    assert.equal(doc.getElementById('name').textContent, 'Settings');
    assert.equal(doc.getElementById('unmarked').textContent, 'Knowledge');
    assert.match(doc.querySelector('aside button').getAttribute('aria-label'), /Settings/);
    assert.notEqual(doc.getElementById('market').textContent, 'Open marketplace');
    assert.equal(doc.getElementById('normal').textContent, '設定');
});

test('sidecar detail titles use their structural context without swallowing ordinary dialog controls', t => {
    const { doc, run } = isolatedRuntime(t,
        '<div role="dialog"><header><span id="name">Settings</span><span>Running</span></header>' +
        '<p>Side Pane UI Available</p><p>Host Endpoint</p><button id="settings">Settings</button></div>' +
        '<span id="normal">Settings</span>');
    run();
    assert.equal(doc.getElementById('name').textContent, 'Settings');
    assert.equal(doc.getElementById('settings').textContent, '設定');
    assert.equal(doc.getElementById('normal').textContent, '設定');
});

test('tool labels inside styled containers translate without touching payloads or opt-outs', t => {
    const { doc, run } = isolatedRuntime(t,
        '<div data-testid="tool-call-result" class="font-mono"><div><span id="label">arguments</span><button>Copy</button></div>' +
        '<pre id="payload">arguments Settings</pre></div>' +
        '<div data-testid="tool-call-result" class="font-mono" translate="no"><span id="opt">arguments</span><pre>Settings</pre></div>' +
        '<div data-testid="planner-response-text"><span id="response">arguments</span><pre>Settings</pre></div>' +
        '<span id="identifier">arguments</span>');
    run();
    assert.equal(doc.getElementById('label').textContent, '參數');
    assert.equal(doc.getElementById('payload').textContent, 'arguments Settings');
    assert.equal(doc.getElementById('opt').textContent, 'arguments');
    assert.equal(doc.getElementById('response').textContent, 'arguments');
    assert.equal(doc.getElementById('identifier').textContent, 'arguments');
});

test('external origins cannot opt into built-in translation by copying a Swarm marker', t => {
    const { doc, run } = isolatedRuntime(t, '<div id="swarm-title">Settings</div><span id="replay-label">Settings</span>',
        { url: 'https://third-party.example.invalid/plugin', subframe: true });
    run();
    assert.equal(doc.body.textContent, 'SettingsSettings');
});

test('moving an unchanged plugin name into ordinary UI invalidates the negative translation cache', async t => {
    const { doc, settle } = await observedRuntime(t, '<div data-testid="plugin-name"><span id="reused">Settings</span></div>');
    const reused = doc.getElementById('reused');
    assert.equal(reused.textContent, 'Settings');
    doc.body.appendChild(reused);
    await settle();
    assert.equal(reused.textContent, '設定');
});

test('one mutation delivery walks nested insertions once and skips its own text writes', async t => {
    const { doc, win, settle } = await observedRuntime(t, '');
    const panel = doc.createElement('section');
    win.__translationVisits = 0;
    doc.body.appendChild(panel);
    for (let i = 0; i < 80; i++) {
        const child = doc.createElement('span');
        child.textContent = 'Settings';
        panel.appendChild(child);
    }
    await settle();
    assert.equal(panel.textContent, '設定'.repeat(80));
    assert.ok(win.__translationVisits <= 170, 'nested additions should require one walk, got ' + win.__translationVisits);
});

test('sidecar and file tab identifiers preserve names even when they match built-in tab labels', t => {
    const { doc, run } = isolatedRuntime(t,
        '<button data-tab-id="sidecar__custom__view"><div class="agy-aux-tab-title" id="plugin" title="Review">Review</div></button>' +
        '<button data-tab-id="file__Settings"><div class="agy-aux-tab-title" id="file">Files</div></button>' +
        '<button data-tab-id="review"><div class="agy-aux-tab-title" id="builtin" title="Plan">Review</div></button>');
    run();
    assert.equal(doc.getElementById('plugin').textContent, 'Review');
    assert.equal(doc.getElementById('plugin').title, 'Review');
    assert.equal(doc.getElementById('file').textContent, 'Files');
    assert.notEqual(doc.getElementById('builtin').textContent, 'Review');
    assert.equal(doc.getElementById('builtin').title, 'Plan');
});

test('numeric 2.36 controls translate split nodes without treating arbitrary text as a count', t => {
    const { doc, run } = isolatedRuntime(t, '<button id="reset"></button><button id="show"></button><button id="restore"></button>' +
        '<div id="ordinary">Show all (</div><pre id="code"></pre>');
    const reset = doc.getElementById('reset'), show = doc.getElementById('show'), restore = doc.getElementById('restore');
    reset.append('Reset (', '3', ' cleared)');
    show.append('Show all (', '12', ')');
    restore.append('Restore ', '7', ' cleared');
    doc.getElementById('code').append('Reset (', '3', ' cleared)');
    run();
    assert.equal(reset.textContent, '重設（已清除 3 項）');
    assert.equal(show.textContent, '顯示全部（12）');
    assert.equal(restore.textContent, '還原已清除的 7 項');
    assert.equal(doc.getElementById('ordinary').textContent, 'Show all (');
    assert.equal(doc.getElementById('code').textContent, 'Reset (3 cleared)');
});

test('tool chrome handling cannot change actual thinking text or cross a protected shadow host', t => {
    const { doc, run } = isolatedRuntime(t,
        '<div data-testid="mcp-tool-step"><button data-testid="thinking-collapsible-trigger"><span class="google-symbols">expand_more</span>Thought for 3s</button>' +
        '<div class="font-mono"><span id="thought">arguments</span><pre>Settings</pre></div></div>' +
        '<div translate="no" id="shadow"></div>');
    const root = doc.getElementById('shadow').attachShadow({ mode: 'open' });
    root.innerHTML = '<span title="Settings">Settings</span>';
    run();
    assert.equal(doc.getElementById('thought').textContent, 'arguments');
    assert.equal(root.firstChild.textContent, 'Settings');
    assert.equal(root.firstChild.title, 'Settings');
});

test('a delayed local built-in frame activates after its Swarm marker appears', async t => {
    const dom = new JSDOM('<!doctype html><body><div data-sidecar-id="swarm/swarm_board"><iframe data-testid="sidecar-iframe"></iframe></div></body>', { runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    const win = dom.window.document.querySelector('iframe').contentWindow;
    const doc = win.document;
    win.setTimeout = () => 0;
    doc.body.innerHTML = '<span id="initial">Settings</span>';
    win.eval(generateJs());
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(doc.getElementById('initial').textContent, 'Settings');
    const marker = doc.createElement('div');
    marker.id = 'swarm-title';
    marker.textContent = 'Settings';
    doc.body.append(marker);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(doc.getElementById('initial').textContent, '設定');
    assert.equal(marker.textContent, '設定');
});

test('only the canonical built-in sidecar origin may use the Swarm document markers', t => {
    for (const [url, expected] of [
        ['plugin://swarm--swarm_board-4321/', '設定'],
        ['plugin://swarm-evil-4321/', 'Settings'],
        ['plugin://swarm--swarm_board-65536/', 'Settings'],
        ['http://localhost:4321/', 'Settings']
    ]) {
        const { doc, run } = isolatedRuntime(t, '<div id="swarm-title">Settings</div>', { url, subframe: true });
        run();
        assert.equal(doc.body.textContent, expected, url);
    }
});

test('moving owned translations into protected content restores only the text and attributes still owned by the runtime', async t => {
    const { doc, settle } = await observedRuntime(t,
        '<span id="name" title="Settings">Settings</span><div data-testid="plugin-name" id="plugin"></div>' +
        '<span id="opt" title="Settings">Settings</span><span id="authored" title="Settings">Settings</span><pre id="code"></pre>');
    const name = doc.getElementById('name'), opt = doc.getElementById('opt'), authored = doc.getElementById('authored');
    assert.equal(name.textContent, '設定');
    assert.equal(name.title, '設定');
    doc.getElementById('plugin').append(name);
    opt.setAttribute('translate', 'no');
    authored.firstChild.data = '使用者自行撰寫的內容';
    authored.title = '使用者自己的標題';
    doc.getElementById('code').append(authored);
    await settle();
    assert.equal(name.textContent, 'Settings');
    assert.equal(name.title, 'Settings');
    assert.equal(opt.textContent, 'Settings');
    assert.equal(opt.title, 'Settings');
    assert.equal(authored.textContent, '使用者自行撰寫的內容');
    assert.equal(authored.title, '使用者自己的標題');
    doc.body.append(name);
    opt.removeAttribute('translate');
    await settle();
    assert.equal(name.textContent, '設定');
    assert.equal(opt.textContent, '設定');
});

test('a full runtime load leaves third-party frame markup, language and native hooks untouched', async t => {
    const dom = new JSDOM('<!doctype html><body><iframe></iframe></body>', { runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    const win = dom.window.document.querySelector('iframe').contentWindow;
    const doc = win.document;
    doc.documentElement.lang = 'en';
    doc.head.innerHTML = '<style>body { color: red; }</style>';
    doc.body.innerHTML = '<div id="swarm-title">Settings</div><span class="google-symbols">comment</span>';
    win.setTimeout = () => 0;
    const nativeMenu = () => {};
    win.electronNative = { showContextMenu: nativeMenu };
    const attachShadow = win.Element.prototype.attachShadow;
    const markup = doc.documentElement.outerHTML;
    win.eval(generateJs());
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(doc.documentElement.outerHTML, markup);
    assert.equal(win.electronNative.showContextMenu, nativeMenu);
    assert.equal(win.Element.prototype.attachShadow, attachShadow);
});
