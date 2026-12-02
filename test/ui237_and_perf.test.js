'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

function loadRuntime(traditional = true) {
    const prev = process.argv;
    process.argv = traditional ? [...prev.filter(a => a !== '--tw'), '--tw'] : prev.filter(a => a !== '--tw');
    const enginePath = require.resolve('../localization_engine');
    delete require.cache[enginePath];
    const { generateJs } = require('../localization_engine');
    const code = generateJs();
    process.argv = prev;
    return code;
}

class PerfMockNode {
    constructor(type, tag = '', value = '') {
        this.nodeType = type;
        this.tagName = tag;
        this.nodeValue = value;
        this.childNodes = [];
        this.parentElement = null;
        this.className = '';
        this._attrs = {};
        this.classList = { contains: c => this.className.split(/\s+/).includes(c) };
    }
    appendChild(ch) {
        ch.parentElement = this;
        this.childNodes.push(ch);
        return ch;
    }
    get childElementCount() {
        let count = 0;
        for (let i = 0; i < this.childNodes.length; i++) {
            if (this.childNodes[i].nodeType === 1) count++;
        }
        return count;
    }
    get children() {
        return this.childNodes.filter(c => c.nodeType === 1);
    }
    get firstChild() {
        return this.childNodes[0] || null;
    }
    get nextSibling() {
        if (!this.parentElement) return null;
        const idx = this.parentElement.childNodes.indexOf(this);
        return idx >= 0 ? (this.parentElement.childNodes[idx + 1] || null) : null;
    }
    get previousSibling() {
        if (!this.parentElement) return null;
        const idx = this.parentElement.childNodes.indexOf(this);
        return idx > 0 ? this.parentElement.childNodes[idx - 1] : null;
    }
    getAttribute(k) {
        return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null;
    }
    hasAttribute(k) {
        return Object.prototype.hasOwnProperty.call(this._attrs, k);
    }
    setAttribute(k, v) {
        this._attrs[k] = v;
    }
    _collectText() {
        if (this.nodeType === 3) return this.nodeValue || '';
        let s = '';
        for (let i = 0; i < this.childNodes.length; i++) {
            s += this.childNodes[i]._collectText();
        }
        return s;
    }
}

test('v2.37.0 UI localization, rule precedence, and scoped isolation work in TC and SC', async t => {
    for (const traditional of [true, false]) {
        const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
        t.after(() => dom.window.close());
        const win = dom.window;
        const doc = win.document;
        win.setTimeout = () => 0;
        win.eval(loadRuntime(traditional));

        const box = doc.createElement('div');
        box.innerHTML = [
            '<button aria-label="Add &amp; apply Dark Mode">Add &amp; apply</button>',
            '<button aria-label="Enable &amp; apply Dark Mode">Enable &amp; apply</button>',
            '<button aria-label="Apply Dark Mode">Apply</button>',
            '<button aria-label="Adding Dark Mode">Adding...</button>',
            '<button aria-label="Enabling Dark Mode">Enabling...</button>',
            '<button aria-label="Applied Dark Mode">Applied</button>',
            '<button data-testid="session-copy-thread-link" aria-label="Copy thread link" title="Copied thread link">Copy thread link</button>',
            '<span aria-label="Thread link copied">Thread link copied</span>',
            '<button data-testid="remote-automation-chat-setup">Set up in chat</button>',
            '<button data-testid="cloud-trigger-detail-edit-in-chat" aria-label="Edit Daily Sync in chat">Edit in chat</button>',
            '<section data-testid="remote-automation-chat-card" aria-label="Set up remote automation in chat">',
            '<p>Set up or change a remote automation in chat</p>',
            '<p>Describe what should run and when — the agent will ask any follow-up questions and configure the schedule for you.</p>',
            '</section>',
            '<button aria-label="Retry loading sign-in for GitHub">Sign-in is currently unavailable.</button>',
            '<span id="link-title">Couldn\'t load Google Doc link title</span>',
            '<span id="link-denied">You don\'t have access to this Google Doc link, so its title couldn\'t be added.</span>',
            '<span id="link-timeout">Timed out fetching the link\'s title.</span>',
            '<span id="link-failed">Couldn\'t fetch the Google Doc link\'s title.</span>',
            '<span id="react-with">React with thumbs up</span>',
            '<button data-testid="session-reaction-details-toggle">Remove your reaction</button>',
            '<li data-testid="session-reaction-overflow">and 3 others</li>',
            '<li data-testid="session-reaction-overflow-single">1 person</li>',
            '<div data-testid="session-message-quote-block"><span id="quoted-fallback">Message</span><span>Quoted message</span></div>',
            '<div data-testid="chat-mention-menu"><div data-testid="chat-mention-section-header" id="mention-people">People</div></div>',
            '<span data-testid="permissions-default-tag"><span>From settings</span><span id="proj-setting">MyRepo setting</span></span>',
            '<span id="oauth-err">OAuth sign-in URL is not available for provider: github</span>',
            '<span id="perm-err">Could not apply the selected permissions: invalid syntax</span>',
            '<span id="auto-mgr">Managed by the daily automation</span>',
            '<span id="run-now">Running “Daily Sync” now</span>'
        ].join('');

        // Generic words must NOT leak outside their intended components, and pre-filled chat prompts in Lexical editor stay English
        const isolation = doc.createElement('div');
        isolation.innerHTML = [
            '<span id="plain-msg">Message</span>',
            '<span id="plain-people">People</span>',
            '<span id="plain-bug">Bug</span>',
            '<span id="plain-rocket">Rocket</span>',
            '<span id="plain-key">Key</span>',
            '<div data-lexical-editor="true" id="chat-prompt">Help me set up a remote automation to check logs</div>'
        ].join('');
        doc.body.append(box, isolation);
        win.__agCnRuntimeStart();

        const btns = box.querySelectorAll('button');
        if (traditional) {
            assert.equal(btns[0].getAttribute('aria-label'), '新增並套用 Dark Mode');
            assert.equal(btns[1].getAttribute('aria-label'), '啟用並套用 Dark Mode');
            assert.equal(btns[2].getAttribute('aria-label'), '套用 Dark Mode');
            assert.equal(btns[3].getAttribute('aria-label'), '正在新增 Dark Mode');
            assert.equal(btns[4].getAttribute('aria-label'), '正在啟用 Dark Mode');
            assert.equal(btns[5].getAttribute('aria-label'), '已套用 Dark Mode');
            assert.equal(btns[6].getAttribute('aria-label'), '複製討論串連結');
            assert.equal(btns[6].getAttribute('title'), '已複製討論串連結');
            assert.equal(btns[7].textContent, '在對話中設定');
            assert.equal(btns[8].textContent, '在對話中編輯');
            assert.equal(btns[8].getAttribute('aria-label'), '在對話中編輯 Daily Sync');
            assert.equal(btns[9].getAttribute('aria-label'), '重試載入 GitHub 的登入狀態');
            assert.equal(btns[9].textContent, '目前無法登入。');
            assert.equal(box.querySelector('#link-title').textContent, '無法載入 Google Doc 連結標題');
            assert.equal(box.querySelector('#link-denied').textContent, '您沒有此 Google Doc 連結的存取權限，因此無法新增標題。');
            assert.equal(box.querySelector('#link-timeout').textContent, '擷取連結標題逾時。');
            assert.equal(box.querySelector('#link-failed').textContent, '無法擷取 Google Doc 連結標題。');
            assert.equal(box.querySelector('#react-with').textContent, '以 讚 回應');
            assert.equal(box.querySelector('[data-testid="session-reaction-details-toggle"]').textContent, '移除您的回應');
            assert.equal(box.querySelector('[data-testid="session-reaction-overflow"]').textContent, '以及其他 3 人');
            assert.equal(box.querySelector('[data-testid="session-reaction-overflow-single"]').textContent, '1 人');
            assert.equal(box.querySelector('#quoted-fallback').textContent, '訊息');
            assert.equal(box.querySelector('#mention-people').textContent, '人員');
            assert.equal(box.querySelector('#proj-setting').textContent, 'MyRepo設定');
            assert.equal(box.querySelector('#oauth-err').textContent, '提供者 github 不提供 OAuth 登入網址');
            assert.equal(box.querySelector('#perm-err').textContent, '無法套用所選權限：invalid syntax');
            assert.equal(box.querySelector('#auto-mgr').textContent, '由「daily」自動化任務管理');
            assert.equal(box.querySelector('#run-now').textContent, '正在立即執行「Daily Sync」');
        } else {
            assert.equal(btns[0].getAttribute('aria-label'), '添加并应用 Dark Mode');
            assert.equal(btns[1].getAttribute('aria-label'), '启用并应用 Dark Mode');
            assert.equal(btns[6].getAttribute('aria-label'), '复制讨论串链接');
            assert.equal(btns[7].textContent, '在聊天中配置');
            assert.equal(box.querySelector('#quoted-fallback').textContent, '消息');
            assert.equal(box.querySelector('#mention-people').textContent, '人员');
        }

        assert.equal(isolation.querySelector('#plain-msg').textContent, 'Message');
        assert.equal(isolation.querySelector('#plain-people').textContent, 'People');
        assert.equal(isolation.querySelector('#plain-bug').textContent, 'Bug');
        assert.equal(isolation.querySelector('#plain-rocket').textContent, 'Rocket');
        assert.equal(isolation.querySelector('#plain-key').textContent, 'Key');
        assert.equal(isolation.querySelector('#chat-prompt').textContent, 'Help me set up a remote automation to check logs');
    }
});

test('scoped feeds, credentials, search, and coordinator icons isolate outside panels and translate inside', async t => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    const win = dom.window;
    const doc = win.document;
    win.setTimeout = () => 0;
    win.eval(loadRuntime(true));

    const root = doc.createElement('div');
    root.innerHTML = [
        '<div data-testid="feeds-view"><h1>Feeds</h1><section><h3>Deliverable</h3><span>Earlier</span><button>Inspect</button><button>Respond</button></section></div>',
        '<div data-testid="credential-modal"><span id="cred-type">Type</span><label>Key</label><label>Value</label><button data-testid="credential-rotate-1" aria-label="Replace MyKey">Replace</button></div>',
        '<div data-testid="agent-remote-session-search"><div data-testid="agent-remote-session-search-older-banner"><span>Searching 50 loaded messages — older history available</span></div></div>',
        '<button data-testid="aux-pane-floating-composer-status" aria-label="Canceling — restore split view"><span>Canceling</span></button>',
        '<span data-testid="aux-pane-floating-composer-comment-badge"><span>2 Comments</span></span>',
        '<button data-testid="coordinator-icon-option-Rocket" aria-label="Rocket"></button>',
        '<button data-testid="coordinator-icon-option-Bug" aria-label="Bug"></button>',
        '<div id="outside"><span>Deliverable</span>|<span>Earlier</span>|<span>Inspect</span>|<span>Respond</span>|<span>Type</span>|<span>Value</span>|<span>Feeds</span>|<span>Canceling</span></div>'
    ].join('');
    doc.body.appendChild(root);
    win.__agCnRuntimeStart();

    assert.equal(root.querySelector('[data-testid="feeds-view"] h1').textContent, '動態消息');
    assert.equal(root.querySelector('[data-testid="feeds-view"] section').textContent, '交付成果較早檢查回覆');
    assert.equal(root.querySelector('#cred-type').textContent, '類型');
    assert.equal(root.querySelector('[data-testid="credential-rotate-1"]').textContent, '取代');
    assert.equal(root.querySelector('[data-testid="credential-rotate-1"]').getAttribute('aria-label'), '取代 MyKey');
    assert.equal(root.querySelector('[data-testid="aux-pane-floating-composer-status"]').textContent, '正在取消');
    assert.equal(root.querySelector('[data-testid="aux-pane-floating-composer-comment-badge"]').textContent, '2 則評論');
    assert.equal(root.querySelector('[data-testid="coordinator-icon-option-Rocket"]').getAttribute('aria-label'), '火箭');
    assert.equal(root.querySelector('[data-testid="coordinator-icon-option-Bug"]').getAttribute('aria-label'), '臭蟲');
    assert.equal(root.querySelector('#outside').textContent, 'Deliverable|Earlier|Inspect|Respond|Type|Value|Feeds|Canceling');
});

test('long conversation traversal avoids innerText/textContent reads and stays fast with bounded caches', () => {
    let innerTextReads = 0;
    let textContentReads = 0;
    let closestCalls = 0;

    class TrackedNode extends PerfMockNode {
        getRootNode() { return docEl; }
        matches(sel) { return sel.includes('planner-response-text') && this.getAttribute('data-testid') === 'planner-response-text'; }
        closest(sel) {
            closestCalls++;
            let cur = this;
            while (cur) {
                if (sel.includes('planner-response-text') && cur.getAttribute('data-testid') === 'planner-response-text') return cur;
                cur = cur.parentElement;
            }
            return null;
        }
        get innerText() { innerTextReads++; return this._collectText(); }
        get textContent() { textContentReads++; return this._collectText(); }
    }

    const docEl = new TrackedNode(1, 'HTML');
    const body = docEl.appendChild(new TrackedNode(1, 'BODY'));
    const conv = body.appendChild(new TrackedNode(1, 'DIV')).appendChild(new TrackedNode(1, 'DIV'));
    conv.setAttribute('data-testid', 'conversation-view');

    const samplePills = [];
    const sampleMarkdown = [];
    for (let step = 0; step < 356; step++) {
        const stepBox = conv.appendChild(new TrackedNode(1, 'DIV'));
        const pill = stepBox.appendChild(new TrackedNode(1, 'DIV')).appendChild(new TrackedNode(1, 'SPAN'));
        const pillText = pill.appendChild(new TrackedNode(3, '', step % 2 === 0 ? 'Explored' : 'Ran command'));
        if (step < 4) samplePills.push(pillText);
        const md = stepBox.appendChild(new TrackedNode(1, 'DIV'));
        md.setAttribute('data-testid', 'planner-response-text');
        for (let p = 0; p < 10; p++) {
            const sp = md.appendChild(new TrackedNode(1, 'P')).appendChild(new TrackedNode(1, 'SPAN'));
            const mdText = sp.appendChild(new TrackedNode(3, '', `Request log line ${step}:${p} Settings ` + 'x'.repeat(200)));
            if (step === 0 && p === 0) sampleMarkdown.push(mdText);
        }
    }

    const code = loadRuntime(true)
        .replace('function translateNode(node, ancestorChecked = false) {', 'globalThis.__testTranslateNode = translateNode; function translateNode(node, ancestorChecked = false) {')
        .replace('function readBoundedTextRaw(el, maxLen = 500, maxVisited = 48, maxDirectChildren = 16) {', 'globalThis.__testReadBounded = readBoundedTextRaw; function readBoundedTextRaw(el, maxLen = 500, maxVisited = 48, maxDirectChildren = 16) {')
        .replace('function translateExactOrDynamic(t) {', 'globalThis.__testExactOrDynamic = translateExactOrDynamic; globalThis.__testExactCache = EXACT_DYNAMIC_CACHE; function translateExactOrDynamic(t) {');

    const sb = {
        console,
        setTimeout: () => 0,
        clearTimeout: () => {},
        queueMicrotask: () => {},
        document: { readyState: 'loading', addEventListener() {}, body, documentElement: docEl, activeElement: null },
        window: { addEventListener() {} },
        Element: { prototype: {} },
        Node: { TEXT_NODE: 3, ELEMENT_NODE: 1, DOCUMENT_FRAGMENT_NODE: 11 },
        MutationObserver: class { observe() {} }
    };
    sb.globalThis = sb;
    vm.runInNewContext(code, sb);

    const t0 = performance.now();
    sb.__testTranslateNode(body);
    const pass1Ms = performance.now() - t0;

    assert.equal(innerTextReads, 0);
    assert.equal(textContentReads, 0);
    assert.ok(pass1Ms < 1500, `Pass 1 took too long: ${pass1Ms.toFixed(1)}ms`);
    assert.equal(samplePills[0].nodeValue, '已探索');
    assert.equal(samplePills[1].nodeValue, '已執行命令');
    assert.ok(sampleMarkdown[0].nodeValue.startsWith('Request log line 0:0 Settings '));

    innerTextReads = 0;
    textContentReads = 0;
    closestCalls = 0;
    const t1 = performance.now();
    sb.__testTranslateNode(body);
    const pass2Ms = performance.now() - t1;
    assert.equal(innerTextReads, 0);
    assert.equal(textContentReads, 0);
    assert.ok(closestCalls <= 10, `Expected <= 10 closest() calls on Pass 2, got ${closestCalls}`);
    assert.ok(pass2Ms < 400, `Pass 2 took too long: ${pass2Ms.toFixed(1)}ms`);

    // EXACT_DYNAMIC_CACHE short-circuits non-Latin text and evicts cleanly at 8000 entries
    sb.__testExactCache.clear();
    assert.equal(sb.__testExactOrDynamic('設定'), null);
    assert.equal(sb.__testExactCache.size, 0);
    assert.equal(sb.__testExactOrDynamic('Thought for 12s'), '已思考 12 秒');
    for (let i = 0; i < 8200; i++) sb.__testExactOrDynamic(`Unmatched dynamic label ${i}`);
    assert.equal(sb.__testExactCache.size, 8000);
    assert.equal(sb.__testExactCache.has('Thought for 12s'), false);

    // readBoundedTextRaw stops early on 200-shell nesting
    const emptyRoot = new PerfMockNode(1, 'DIV');
    const shellInner = emptyRoot.appendChild(new PerfMockNode(1, 'DIV'));
    const visited = new Set();
    for (let i = 0; i < 200; i++) {
        const d = new PerfMockNode(1, 'DIV');
        Object.defineProperty(d, 'childNodes', { get() { visited.add(i); return []; } });
        shellInner.appendChild(d);
    }
    assert.equal(sb.__testReadBounded(emptyRoot, 500, 32, 16), null);
    assert.ok(visited.size <= 32);
});
