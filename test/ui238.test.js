'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const { patchComputerTrayJs, patchComputerDesktopTrayControllerJs } = require('../src/main_patches');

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

test('v2.38.0 UI localization, declarative rules, contextual JSX, and isolation work in TC and SC', async t => {
    const html = [
        '<div id="replace-modal" data-testid="replace-skill-modal">',
        '  <div id="replace-msg">A personal skill named <strong>my-skill</strong> already exists. Replace it with the selected folder?</div>',
        '</div>',
        '<div id="consent-block">',
        '  <span id="always-never">Always isn\'t offered for <b>Mail</b>: it can reach your messages, files or the web.</span>',
        '  <label id="always-allow-lbl">Always allow Slack (still asks before deleting or sending)</label>',
        '  <label id="never-allow-lbl">Never allow Terminal</label>',
        '</div>',
        '<div id="perm-relaunch">',
        '  <span id="already-on">Already turned on <b>Screen Recording</b>?</span>',
        '  <span id="already-on-flat">Already turned on Screen Recording?</span>',
        '  <button id="relaunch-btn" data-testid="computer-permissions-relaunch-hint" aria-label="Relaunch Antigravity for Screen Recording">Relaunch ↻</button>',
        '</div>',
        '<div id="chrome-cookies">',
        '  <p id="chrome-blocked">Chrome blocked cookie access while running. Open <code>chrome://inspect/#remote-debugging</code> in Chrome, turn on remote debugging, then try again.</p>',
        '  <button id="chrome-import-btn" data-testid="url-security-chrome-import-button"><span>Import cookies from Chrome (Work)</span></button>',
        '  <div id="chrome-split-btn" data-testid="url-security-chrome-import-button"><span>Import cookies from Chrome (<!-- -->Default<!-- -->)</span></div>',
        '  <span id="chrome-imported">Imported 3 cookies from Chrome Work and reloaded github.com.</span>',
        '  <span id="chrome-empty">No cookies found for github.com in Chrome.</span>',
        '  <ul><li data-site="example.com"><button id="site-import">Import</button></li></ul>',
        '</div>',
        '<div id="shared-list">Opened from <span>Workspace</span> — edits here update the single shared list.</div>',
        '<div id="delete-modal">',
        '  <h2 id="delete-title">Delete All Gemini Data?</h2>',
        '  <p id="delete-desc">This permanently deletes all of your <!-- -->Gemini<!-- --> conversations, projects, scheduled tasks, connected plugins and settings, and stops any running <!-- -->gemini<!-- -->. It can\'t be undone. Data in the desktop app and your Google account are not affected, and you can keep using <!-- -->Gemini<!-- --> afterwards.</p>',
        '  <p id="delete-desc-flat">This permanently deletes all of your Gemini conversations, projects, scheduled tasks, connected plugins and settings, and stops any running gemini. It can\'t be undone. Data in the desktop app and your Google account are not affected, and you can keep using Gemini afterwards.</p>',
        '</div>',
        '<div id="banked-resets">',
        '  <span id="banked-badge">3 banked resets available</span>',
        '  <button id="banked-btn">Use banked reset (2 left)</button>',
        '  <button id="banked-confirm">Resetting...</button>',
        '  <span id="banked-hint" data-testid="banked-reset-offer-hint">You have <strong>Monthly Reset</strong> — use it now to restore 100%.</span>',
        '  <div id="banked-confirm-desc" data-testid="banked-reset-confirm-description">This will restore your <!-- --><span>Pro Quota</span><!-- --> back to 100% using your <!-- --><span>soonest-expiring banked reset</span><!-- --> (<span>Gemini quota reset</span>, expires Dec 31<!-- -->). You will have <!-- --><span>2 banked resets</span><!-- --> remaining afterwards.</div>',
        '  <div id="banked-confirm-merged" data-testid="banked-reset-confirm-description">This will restore your <span>Pro Quota</span> back to 100% using your <span>soonest-expiring banked reset</span> (<span>Gemini quota reset</span>, expires Dec 31). You will have <span>2 banked resets</span> remaining afterwards.</div>',
        '  <div id="banked-zero-desc" data-testid="banked-reset-confirm-description">). You will have <!-- --><span>no banked resets</span><!-- --> remaining afterwards.</div>',
        '</div>',
        '<div id="cua-confirm">',
        '  <div id="cua-takeover">You\'re in control — the agent has stopped. Finish in<!-- --> <!-- -->the app<!-- -->, then message the agent if you want it to continue.</div>',
        '  <div id="cua-takeover-flat">You\'re in control — the agent has stopped. Finish in Terminal, then message the agent if you want it to continue.</div>',
        '  <div id="cua-open-approve"><span>A sensitive action is waiting.</span><!-- --> <!-- -->Open <!-- -->the app<!-- --> to approve or take over.</div>',
        '  <div id="cua-open-approve-flat">Open Finder to approve or take over.</div>',
        '  <div id="verified-by">Verified by Finder</div>',
        '  <div>',
        '    <div id="verified-only" class="font-medium">Verified</div>',
        '    <img id="crop-img" data-testid="computer-confirmation-crop" alt="Screenshot of the target in the app" />',
        '    <div class="flex gap-1.5"><span id="d3-action" class="shrink-0 text-secondary-foreground">Action:</span><span id="d3-action-val">Send · keyboard</span></div>',
        '    <div class="flex gap-1.5"><span id="d3-to" class="shrink-0 text-secondary-foreground">To:</span><span id="d3-to-val">not available</span></div>',
        '    <div class="flex gap-1.5"><span id="d3-site" class="shrink-0 text-secondary-foreground">Site:</span><span>mail.google.com</span></div>',
        '  </div>',
        '</div>',
        '<div id="upload-box">',
        '  <span id="upload-prog" class="truncate">Uploading <b>report.pdf</b>...</span>',
        '  <span id="upload-retry">Upload failed. Click to retry.</span>',
        '</div>',
        '<div id="misc-v238">',
        '  <div id="call-chips"><button><span>Understood me</span></button><button><span id="chip-accurate">Accurate</span></button></div>',
        '  <div id="app-policy" data-testid="computer-app-policy-select-com.apple.Safari" role="listbox"><span id="policy-always">Always</span><span id="last-used">Last used 2026/12/06</span><span id="never-used">Never used</span></div>',
        '  <div><span>Email</span><span id="email-hidden">Hidden</span></div>',
        '  <div><span id="cred-loc">Location</span><div role="combobox"></div></div>',
        '  <div data-testid="session-delivery-chip" title="Queued for delivery to the agent"><span id="chip-queued">Queued</span></div>',
        '  <button id="trust-btn" data-testid="folder-trust-btn" aria-label="Trust /Users/test/repo">Trust</button>',
        '  <button id="untrust-btn" data-testid="folder-untrust-btn" aria-label="Untrust /Users/test/repo">Untrust</button>',
        '  <p id="midpage-desc">Research US case law, statutes, and regulations, plus live dockets from federal and state courts. A Midpage account is required.</p>',
        '</div>',
        '<div id="isolation">',
        '  <span id="iso-action">Action</span>',
        '  <span id="iso-action-val">Send · keyboard</span>',
        '  <span id="iso-always">Always</span>',
        '  <span id="iso-accurate">Accurate</span>',
        '  <span id="iso-hidden">Hidden</span>',
        '  <span id="iso-import">Import</span>',
        '  <span id="iso-location">Location</span>',
        '  <span id="iso-queued">Queued</span>',
        '  <span id="iso-trust">Trust</span>',
        '  <span id="iso-trust-sentence">Trust me on this feature</span>',
        '  <span id="iso-verified">Verified</span>',
        '</div>'
    ].join('\n');

    for (const traditional of [true, false]) {
        const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { runScripts: 'outside-only' });
        t.after(() => dom.window.close());
        const win = dom.window;
        win.setTimeout = () => 0;
        win.eval(loadRuntime(traditional));
        win.__agCnRuntimeStart();
        const doc = win.document;

        if (traditional) {
            assert.equal(doc.getElementById('replace-msg').textContent, '名為 my-skill 的個人技能已存在。是否使用所選資料夾加以取代？');
            assert.equal(doc.getElementById('always-never').textContent, '無法為 Mail 提供「一律允許」：它可以存取您的訊息、檔案或網頁。');
            assert.equal(doc.getElementById('always-allow-lbl').textContent, '一律允許 Slack（刪除或傳送前仍會詢問）');
            assert.equal(doc.getElementById('never-allow-lbl').textContent, '永不允許 Terminal');
            assert.equal(doc.getElementById('already-on').textContent, '已開啟螢幕錄影？');
            assert.equal(doc.getElementById('already-on-flat').textContent, '已開啟螢幕錄影？');
            assert.equal(doc.getElementById('relaunch-btn').getAttribute('aria-label'), '為 Screen Recording 重新啟動 Antigravity');
            assert.equal(doc.getElementById('chrome-blocked').textContent, 'Chrome 在執行期間封鎖了 Cookie 存取。請在 Chrome 中開啟 chrome://inspect/#remote-debugging，開啟遠端偵錯，然後重試。');
            assert.equal(doc.getElementById('chrome-import-btn').textContent, '從 Chrome 匯入 Cookie (Work)');
            assert.equal(doc.getElementById('chrome-split-btn').textContent, '從 Chrome 匯入 Cookie (Default)');
            assert.equal(doc.getElementById('chrome-imported').textContent, '已從 Chrome Work 匯入 3 個 Cookie 並重新載入 github.com。');
            assert.equal(doc.getElementById('chrome-empty').textContent, '在 Chrome 中找不到 github.com 的 Cookie。');
            assert.equal(doc.getElementById('site-import').textContent, '匯入');
            assert.equal(doc.getElementById('shared-list').textContent, '開啟自工作區 — 此處的編輯會更新唯一的共用清單。');
            assert.equal(doc.getElementById('delete-title').textContent, '刪除所有 Gemini 資料？');
            assert.match(doc.getElementById('delete-desc').textContent, /這將永久刪除您的所有 Gemini 對話、專案、排程任務、已連結外掛程式與設定.*桌面應用程式與您的 Google 帳戶/);
            assert.match(doc.getElementById('delete-desc-flat').textContent, /這將永久刪除您的所有 Gemini 對話、專案、排程任務、已連結外掛程式與設定.*桌面應用程式與您的 Google 帳戶/);
            assert.equal(doc.getElementById('banked-badge').textContent, '3 次可用儲備重設');
            assert.equal(doc.getElementById('banked-btn').textContent, '使用儲備重設（剩餘 2 次）');
            assert.equal(doc.getElementById('banked-confirm').textContent, '正在重設...');
            assert.equal(doc.getElementById('banked-hint').textContent, '您擁有 Monthly Reset — 立即使用以恢復至 100%。');
            assert.equal(doc.getElementById('banked-confirm-desc').textContent, '這將把您的 Pro Quota 恢復至 100%（本次消耗您的最快到期的儲備重設 (Gemini 配額重設，到期日：Dec 31）。操作後您還將剩餘 2 次儲備重設。');
            assert.equal(doc.getElementById('banked-confirm-merged').textContent, '這將把您的 Pro Quota 恢復至 100%（本次消耗您的最快到期的儲備重設 (Gemini 配額重設，到期日：Dec 31）。操作後您還將剩餘 2 次儲備重設。');
            assert.equal(doc.getElementById('banked-zero-desc').textContent, '）。操作後您還將剩餘 0 次儲備重設。');
            assert.equal(doc.getElementById('cua-takeover').textContent, '已由您接管 — 代理已停止。請在該應用程式中完成操作，如需代理繼續請傳送訊息給它。');
            assert.equal(doc.getElementById('cua-takeover-flat').textContent, '已由您接管 — 代理已停止。請在 Terminal 中完成操作，如需代理繼續請傳送訊息給它。');
            assert.equal(doc.getElementById('cua-open-approve').textContent, '有一項敏感操作正在等待確認。開啟該應用程式以核准或接管。');
            assert.equal(doc.getElementById('cua-open-approve-flat').textContent, '請開啟 Finder 以核准或接管。');
            assert.equal(doc.getElementById('verified-by').textContent, '已由 Finder 驗證');
            assert.equal(doc.getElementById('verified-only').textContent, '已驗證');
            assert.equal(doc.getElementById('crop-img').getAttribute('alt'), '該應用程式 中 目標元素 的螢幕擷取畫面');
            assert.equal(doc.getElementById('d3-action').textContent, '操作:');
            assert.equal(doc.getElementById('d3-action-val').textContent, '傳送 · keyboard');
            assert.equal(doc.getElementById('d3-to').textContent, '收件者:');
            assert.equal(doc.getElementById('d3-to-val').textContent, '不可用');
            assert.equal(doc.getElementById('d3-site').textContent, '網站:');
            assert.equal(doc.getElementById('upload-prog').textContent, '正在上傳 report.pdf...');
            assert.equal(doc.getElementById('upload-retry').textContent, '上傳失敗。按一下重試。');
            assert.equal(doc.getElementById('chip-accurate').textContent, '準確');
            assert.equal(doc.getElementById('policy-always').textContent, '一律');
            assert.equal(doc.getElementById('last-used').textContent, '上次使用：2026/12/06');
            assert.equal(doc.getElementById('never-used').textContent, '從未使用');
            assert.equal(doc.getElementById('email-hidden').textContent, '已隱藏');
            assert.equal(doc.getElementById('cred-loc').textContent, '位置');
            assert.equal(doc.getElementById('chip-queued').textContent, '已排隊');
            assert.equal(doc.getElementById('trust-btn').textContent, '信任');
            assert.equal(doc.getElementById('trust-btn').getAttribute('aria-label'), '信任 /Users/test/repo');
            assert.equal(doc.getElementById('untrust-btn').textContent, '取消信任');
            assert.equal(doc.getElementById('untrust-btn').getAttribute('aria-label'), '取消信任 /Users/test/repo');
            assert.match(doc.getElementById('midpage-desc').textContent, /需要 Midpage 帳戶/);
        } else {
            assert.equal(doc.getElementById('replace-msg').textContent, '名为 my-skill 的个人技能已存在。是否使用所选文件夹将其替换？');
            assert.equal(doc.getElementById('always-never').textContent, '无法为 Mail 提供“始终允许”：它可以访问您的消息、文件或网页。');
            assert.equal(doc.getElementById('d3-action-val').textContent, '发送 · keyboard');
            assert.equal(doc.getElementById('upload-retry').textContent, '上传失败。点击重试。');
        }

        // Strict isolation: ambiguous words outside their component scope must remain untouched
        assert.equal(doc.getElementById('iso-action').textContent, 'Action');
        assert.equal(doc.getElementById('iso-action-val').textContent, 'Send · keyboard');
        assert.equal(doc.getElementById('iso-always').textContent, 'Always');
        assert.equal(doc.getElementById('iso-accurate').textContent, 'Accurate');
        assert.equal(doc.getElementById('iso-hidden').textContent, 'Hidden');
        assert.equal(doc.getElementById('iso-import').textContent, 'Import');
        assert.equal(doc.getElementById('iso-location').textContent, 'Location');
        assert.equal(doc.getElementById('iso-queued').textContent, 'Queued');
        assert.equal(doc.getElementById('iso-trust').textContent, 'Trust');
        assert.equal(doc.getElementById('iso-trust-sentence').textContent, 'Trust me on this feature');
        assert.equal(doc.getElementById('iso-verified').textContent, 'Verified');
    }
});

test('v2.38.0 main_patches localize computerTray notifications and desktopTrayController menu labels', () => {
    const traySample = [
        'const n = new Notification({',
        "  title: row.status === 'needs_confirmation'",
        "    ? 'An agent needs your confirmation'",
        "    : 'An agent needs your permission',",
        '  body: row.label',
        '});'
    ].join('\n');
    const controllerSample = [
        'const STATUS_TEXT = {',
        "  needs_confirmation: 'Needs confirmation',",
        "  needs_permission: 'Needs permission',",
        '  in_control: "You\'re in control",',
        "  working: 'Working',",
        '};',
        'function build(r) {',
        "  const items = [{ label: 'Review in Hub' }, {",
        "    label: r.status === 'needs_confirmation' ? 'Deny && Stop' : 'Stop',",
        '  }];',
        "  return [{ id: 'computer-stop-all', label: 'Stop all agents' }, ...items, STATUS_TEXT[r.status]];",
        '}'
    ].join('\n');

    const patchedTrayTw = patchComputerTrayJs(traySample, true);
    assert.match(patchedTrayTw, /有代理需要您確認/);
    assert.match(patchedTrayTw, /有代理需要您的權限/);

    const patchedCtrlTw = patchComputerDesktopTrayControllerJs(controllerSample, true);
    const outTw = vm.runInNewContext(`${patchedCtrlTw}; build({ status: 'needs_confirmation' });`);
    assert.equal(outTw[0].label, '停止所有代理');
    assert.equal(outTw[1].label, '在 Hub 中檢閱');
    assert.equal(outTw[2].label, '拒絕並停止');
    assert.equal(outTw[3], '需要確認');

    const patchedCtrlSc = patchComputerDesktopTrayControllerJs(controllerSample, false);
    const outSc = vm.runInNewContext(`${patchedCtrlSc}; build({ status: 'needs_permission' });`);
    assert.equal(outSc[0].label, '停止所有智能体');
    assert.equal(outSc[1].label, '在 Hub 中查看');
    assert.equal(outSc[2].label, '停止');
    assert.equal(outSc[3], '需要权限');
});

test('dev_tool.js exports scan-marketplace helper and validates scan-ui options', () => {
    const devTool = require('../scripts/dev_tool');
    assert.equal(typeof devTool.getMarketplaceCacheRoot, 'function');
    assert.match(devTool.getMarketplaceCacheRoot(), /marketplaces$/);
    assert.throws(() => devTool.parseScanUiOptions(['--bundle', 'a.js']), /--bundle 與 --version/);
    assert.deepEqual(devTool.parseScanUiOptions(['--bundle', 'a.js', '--version', '2.38.0', '--update-baseline']), {
        updateBaseline: true,
        bundle: 'a.js',
        version: '2.38.0'
    });
});

test('v3.10.1 fixes split-JSX API key link, banked reset splits, System Settings guide, and placeholder gaps in TC and SC', async t => {
    const html = [
        '<div data-testid="api-keys-section">',
        '  <h2>API Keys</h2>',
        '  <div id="api-subtitle">Add <span><a id="api-link" href="https://aistudio.google.com/apikey">your Google AI Studio key</a></span> to use Gemini models at API pricing for chats on this computer.</div>',
        '  <span id="api-active" data-testid="api-keys-status-badge">Active</span>',
        '  <span id="api-saved-end">Saved Gemini API key ending in ab12</span>',
        '  <input id="api-input" placeholder="Enter API key" />',
        '  <span id="api-err-save">Failed to save API key. Please try again.</span>',
        '</div>',
        '<div id="banked-extra">',
        '  <span id="banked-count-split" data-testid="banked-resets-count">2<!-- --> available</span>',
        '  <span id="banked-redeemed">Redeemed Monthly Reset! Pro Quota is back to 100%.</span>',
        '  <span id="banked-expires">2026/12/31 · Expires Dec 31 (5d left)</span>',
        '  <span id="banked-ineligible">Your Gemini usage does not need a reset right now (all covered limits are already at 100%).</span>',
        '  <span id="banked-family">Only your Google One family plan manager can redeem banked resets.</span>',
        '  <span id="banked-unavailable">Banked resets cannot be used right now.</span>',
        '  <span id="banked-fail">Could not reset quota right now. Please try again in a moment.</span>',
        '</div>',
        '<div id="cua-sys-guide">',
        '  <span id="guide-drag">In System Settings, turn on <strong>Antigravity</strong>. If it isn\'t in the list, drag it in from the small window next to System Settings.</span>',
        '  <span id="guide-plus">In System Settings, click <strong>+</strong>, choose <strong>Antigravity</strong>, then turn it on.</span>',
        '  <span id="guide-readd-drag">Already on? Select <strong>Antigravity</strong>, click <strong>–</strong>, then drag it back in from the small window.</span>',
        '  <span id="guide-readd-plus">Already on? Select <strong>Antigravity</strong>, click <strong>–</strong>, then click <strong>+</strong> and add it again.</span>',
        '  <span id="guide-needs-acc">Antigravity needs Accessibility to use your computer.</span>',
        '  <span id="guide-needs-both">Antigravity needs both to use your computer.</span>',
        '</div>',
        '<div id="split-misc">',
        '  <div id="ext-always" data-testid="external-link-confirm-always"><span>Always open <code>https:</code> links without asking</span></div>',
        '  <span id="hold-upload">Hold <kbd>Shift</kbd> to upload</span>',
        '  <span id="hold-agent">Hold <kbd>Shift</kbd> to add to Agent</span>',
        '  <div id="remote-enable">Remote Control isn\'t active on this instance. Enable it in <button>Settings</button>, then reopen this dialog.</div>',
        '  <div id="iframe-hint">Many external websites (such as Google Search, GitHub, or Wikipedia) restrict iframe embedding via <code>X-Frame-Options</code> or <code>CSP</code>. If a page fails to load, use the <span>Open in new tab</span> icon in the URL bar.</div>',
        '  <div id="del-mcp" data-testid="delete-mcp-modal"><div>Are you sure you want to delete <strong>my-mcp</strong>? This will remove it from your MCP configuration.</div></div>',
        '  <div id="del-skill"><div>Delete <strong>my-skill</strong>? This removes it from your config directory.</div></div>',
        '  <ol id="snap-list"><li id="snap-goto">Go to <b>Workspace &gt; Restore to Snapshot</b> in the top menu.</li><li id="snap-pick">Select the latest snapshot from the <b>quick pick</b>.</li></ol>',
        '  <p id="ai-studio-proj">Successfully imported project: <span>my-app</span> from AI Studio</p>',
        '  <span id="acct-switch">Signed in as user@example.com. To use another account, add it in the <a>Settings</a> and make it the default.</span>',
        '  <div id="commit-n"><span>Commit 3 file changes to</span></div>',
        '  <p id="ssh-empty">No hosts in ~/.ssh/config yet. Type one above.</p>',
        '  <div id="mcp-signin" data-testid="mcp-server-browser-sign-in">Finish signing in to GitHub in your browser.</div>',
        '  <div id="mcp-signin-split" data-testid="mcp-server-browser-sign-in">Finish signing in to <!-- -->GitHub<!-- --> in your browser.</div>',
        '  <button id="best-of-btn">Start Best-of-3</button>',
        '  <input id="eg-site" placeholder="e.g., example.com" />',
        '  <div id="run-sel" data-testid="running-selection-bar"><span id="run-sel-cnt">3 selected</span></div>',
        '</div>',
        '<div id="iso-v3101">',
        '  <span id="iso-add">Add</span>',
        '  <span id="iso-avail">available</span>',
        '  <span id="iso-active">Active</span>',
        '  <span id="iso-sel">selected</span>',
        '  <a id="iso-plain-link" href="https://example.com">your Google AI Studio key</a>',
        '</div>'
    ].join('\n');

    for (const traditional of [true, false]) {
        const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { runScripts: 'outside-only' });
        t.after(() => dom.window.close());
        const win = dom.window;
        win.setTimeout = () => 0;
        win.eval(loadRuntime(traditional));
        win.__agCnRuntimeStart();
        const doc = win.document;

        if (traditional) {
            assert.equal(doc.getElementById('api-subtitle').textContent, '新增您的 Google AI Studio 金鑰，即可在這部電腦上的對話中依 API 定價使用 Gemini 模型。');
            assert.equal(doc.getElementById('api-link').textContent, '您的 Google AI Studio 金鑰');
            assert.equal(doc.getElementById('api-active').textContent, '執行中');
            assert.equal(doc.getElementById('api-saved-end').textContent, '已儲存結尾為 ab12 的 Gemini API 金鑰');
            assert.equal(doc.getElementById('api-input').getAttribute('placeholder'), '輸入 API 金鑰');
            assert.equal(doc.getElementById('api-err-save').textContent, '儲存 API 金鑰失敗，請重試。');
            assert.equal(doc.getElementById('banked-count-split').textContent, '2 次可用');
            assert.equal(doc.getElementById('banked-redeemed').textContent, '已兌換 Monthly Reset！Pro Quota 已恢復至 100%。');
            assert.equal(doc.getElementById('banked-expires').textContent, '2026/12/31 · 到期日：Dec 31（剩餘 5 天）');
            assert.equal(doc.getElementById('banked-ineligible').textContent, '您的 Gemini 用量目前無須重設（所有涵蓋的額度均已為 100%）。');
            assert.equal(doc.getElementById('banked-family').textContent, '僅您的 Google One 家庭方案管理員可兌換儲備重設。');
            assert.equal(doc.getElementById('banked-unavailable').textContent, '目前無法使用儲備重設。');
            assert.equal(doc.getElementById('banked-fail').textContent, '目前無法重設配額，請稍後再試一次。');
            assert.equal(doc.getElementById('guide-drag').textContent, '在「系統設定」中，開啟 Antigravity。若清單中未顯示，請從「系統設定」旁的小視窗中將它拖入。');
            assert.equal(doc.getElementById('guide-plus').textContent, '在「系統設定」中，按一下 +，選擇 Antigravity，然後開啟它。');
            assert.equal(doc.getElementById('guide-readd-drag').textContent, '已經開啟？請選取 Antigravity，按一下 –，然後從小視窗中將它拖回。');
            assert.equal(doc.getElementById('guide-readd-plus').textContent, '已經開啟？請選取 Antigravity，按一下 –，然後按一下 + 並重新加入。');
            assert.equal(doc.getElementById('guide-needs-acc').textContent, 'Antigravity 需要「輔助使用」權限才能操作您的電腦。');
            assert.equal(doc.getElementById('guide-needs-both').textContent, 'Antigravity 需要這兩項權限才能操作您的電腦。');
            assert.equal(doc.getElementById('ext-always').textContent, '一律開啟https: 連結而不另行詢問');
            assert.equal(doc.getElementById('hold-upload').textContent, '按住Shift 以上傳');
            assert.equal(doc.getElementById('hold-agent').textContent, '按住Shift 以加入代理');
            assert.equal(doc.getElementById('remote-enable').textContent, '目前執行個體未啟用遠端控制。請在以下位置啟用：設定，然後重新開啟此對話方塊。');
            assert.equal(doc.getElementById('iframe-hint').textContent, '許多外部網站（如 Google 搜尋、GitHub 或維基百科）透過以下機制限制 iframe 內嵌：X-Frame-Options 或 CSP。若頁面載入失敗，請使用網址列中的在新分頁中開啟圖示。');
            assert.equal(doc.getElementById('del-mcp').textContent, '確定要刪除my-mcp 嗎？這將會把它從您的 MCP 設定中移除。');
            assert.equal(doc.getElementById('del-skill').textContent, '刪除my-skill 嗎？這將會把它從您的設定目錄中移除。');
            assert.equal(doc.getElementById('snap-goto').textContent, '前往工作區 > 還原至快照（位於頂部選單）。');
            assert.equal(doc.getElementById('snap-pick').textContent, '從以下位置選擇最新快照：快速選擇。');
            assert.equal(doc.getElementById('ai-studio-proj').textContent, '已成功匯入專案：my-app（來自 AI Studio）');
            assert.equal(doc.getElementById('acct-switch').textContent, '目前已登入 user@example.com。若要使用其他帳戶，請在設定中新增該帳戶並將其設為預設。');
            assert.equal(doc.getElementById('commit-n').textContent, '提交 3 個檔案變更至');
            assert.equal(doc.getElementById('ssh-empty').textContent, '在 ~/.ssh/config 中尚無主機，請在上方輸入。');
            assert.equal(doc.getElementById('mcp-signin').textContent, '請在瀏覽器中完成登入 GitHub。');
            assert.equal(doc.getElementById('mcp-signin-split').textContent, '完成登入至GitHub（請在瀏覽器中完成）。');
            assert.equal(doc.getElementById('best-of-btn').textContent, '啟動 Best-of-3');
            assert.equal(doc.getElementById('eg-site').getAttribute('placeholder'), '例如：example.com');
            assert.equal(doc.getElementById('run-sel-cnt').textContent, '已選取 3 項');
        } else {
            assert.equal(doc.getElementById('api-subtitle').textContent, '添加您的 Google AI Studio 密钥，即可在这台电脑的对话中按 API 定价使用 Gemini 模型。');
            assert.equal(doc.getElementById('api-link').textContent, '您的 Google AI Studio 密钥');
            assert.equal(doc.getElementById('api-active').textContent, '活跃');
            assert.equal(doc.getElementById('api-saved-end').textContent, '已保存结尾为 ab12 的 Gemini API 密钥');
            assert.equal(doc.getElementById('banked-count-split').textContent, '2 次可用');
            assert.equal(doc.getElementById('guide-drag').textContent, '在“系统设置”中，开启 Antigravity。如果列表中没有，请从“系统设置”旁的小窗口中将其拖入。');
            assert.equal(doc.getElementById('del-mcp').textContent, '确定要删除my-mcp 吗？这将从您的 MCP 配置中移除它。');
        }

        // Context isolation
        assert.equal(doc.getElementById('iso-avail').textContent, 'available');
        assert.equal(doc.getElementById('iso-sel').textContent, 'selected');
        assert.equal(doc.getElementById('iso-plain-link').textContent, 'your Google AI Studio key');
    }
});
