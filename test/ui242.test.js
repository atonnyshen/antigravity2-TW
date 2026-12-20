'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { extractUiStringsFromI18nCatalog } = require('../scripts/dev_tool');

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

test('v2.42.0 UI strings, marketplace descriptions, dynamic/plural rules, contextual splits, and isolation work in TC and SC', async t => {
    const html = [
        '<div id="v242-dicts">',
        '  <span id="free-quota">Free</span>',
        '  <span id="pairing-code">10-digit pairing code</span>',
        '  <p id="best-of-n-rc">Best of N is not supported on Remote Control conversations.</p>',
        '  <p id="voice-limit">Daily voice dictation limit reached. Try again later.</p>',
        '  <span id="display-lang">Display language for the application interface</span>',
        '  <span id="browser-unavail">Browser Use unavailable</span>',
        '  <p id="mp-cad">Build 3D CAD models, PCBs &amp; physics sims with a live 3D viewer — parametric parts, 2D DXF/DWG, schematics, FEA/CFD/SPICE, 3D printing &amp; renders. Runs free local open-source tools or connects to licensed desktop &amp; cloud CAD/ECAD/CAE/BIM.</p>',
        '  <p id="mp-framer">Design, update, and publish websites with Framer</p>',
        '  <p id="mp-alize">Search, read and cite official legislation, case law and regulatory texts from the European Union, Luxembourg, Belgium, Spain and France.</p>',
        '</div>',
        '<div id="v242-dynamic">',
        '  <span id="dyn-more">+3 more (Show all)</span>',
        '  <span id="dyn-lines">+5 more lines</span>',
        '  <span id="dyn-conflicts">2 Conflicts</span>',
        '  <span id="dyn-invites">4 invites</span>',
        '  <span id="dyn-plugins">3 plugins</span>',
        '  <span id="dyn-files">12 files changed</span>',
        '  <span id="dyn-tokens-pct">1,000 / 2,000 tokens (50%)</span>',
        '  <span id="dyn-tokens-of">500 of 1,000 tokens</span>',
        '  <span id="dyn-diff">+4 added · 2 removed</span>',
        '  <span id="dyn-pushed">Pushed 2 commits to main.</span>',
        '  <span id="dyn-trust">Trust folders in MyProj?</span>',
        '  <span id="dyn-install">Install folder "/tmp/foo" is already in use</span>',
        '  <span id="dyn-expires">Monthly limit · Expires Dec 31 (5d left)</span>',
        '</div>',
        '<div id="v242-ctx">',
        '  <div id="credits-split">AI Credits are used when you\'ve exceeded your model quota.<!-- --> Keep track of your current AI Credits in the<!-- --> <button id="models-tab-btn" type="button">Models Tab</button>.</div>',
        '  <form><fieldset><legend id="ctx-auth">Authentication</legend></fieldset></form>',
        '  <h2 id="ctx-dictation">Dictation</h2>',
        '  <div data-testid="computer-confirmation-card"><span id="ctx-confirm">Confirmation</span></div>',
        '  <button id="ctx-relaunch" type="button">Relaunch</button>',
        '  <nav><span id="ctx-snoozed">Snoozed</span></nav>',
        '  <div role="menuitem"><span id="ctx-tomorrow">Tomorrow</span></div>',
        '  <span id="ctx-unverified" class="text-warning">Unverified</span>',
        '  <div data-testid="computer-permissions-screen"><span id="ctx-granted" class="sr-only">Granted</span></div>',
        '  <div><span>@</span><span id="ctx-mentioned">Mentioned</span></div>',
        '  <button id="ctx-collapse" type="button">Collapse</button>',
        '  <div data-testid="new-team-agent-row"><span id="ctx-team-member" class="text-muted-foreground">Member</span></div>',
        '  <button id="ctx-private" type="button">Private</button>',
        '  <button id="ctx-shared" type="button">Shared</button>',
        '  <div data-testid="project-invite-row-1"><span id="inv-admin">Admin</span><span id="inv-member">Member</span><span id="inv-by">Invited by @</span><span id="inv-dec">Declining...</span><span id="inv-join">Joining…</span></div>',
        '  <div data-testid="rewind-request-step"><span id="rw-btn">Rewind</span><span id="rw-before">Rewind to before</span></div>',
        '</div>',
        '<div id="v242-isolation">',
        '  <span id="iso-auth">Authentication</span>',
        '  <span id="iso-dictation">Dictation</span>',
        '  <span id="iso-confirm">Confirmation</span>',
        '  <span id="iso-relaunch">Relaunch</span>',
        '  <span id="iso-snoozed">Snoozed</span>',
        '  <span id="iso-tomorrow">Tomorrow</span>',
        '  <span id="iso-unverified">Unverified</span>',
        '  <span id="iso-granted">Granted</span>',
        '  <span id="iso-mentioned">Mentioned</span>',
        '  <span id="iso-collapse">Collapse</span>',
        '  <span id="iso-member">Member</span>',
        '  <span id="iso-private">Private</span>',
        '  <span id="iso-shared">Shared</span>',
        '  <span id="iso-admin">Admin</span>',
        '  <span id="iso-rewind">Rewind</span>',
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

        assert.equal(doc.getElementById('free-quota').textContent, '可用');
        assert.equal(doc.getElementById('dyn-tokens-pct').textContent, '1,000 / 2,000 Token (50%)');
        assert.equal(doc.getElementById('dyn-tokens-of').textContent, '500 / 1,000 Token');
        assert.equal(doc.getElementById('dyn-diff').textContent, '新增 4 · 移除 2');
        assert.equal(doc.getElementById('ctx-tomorrow').textContent, '明天');
        assert.equal(doc.getElementById('ctx-mentioned').textContent, '提及我的');
        assert.equal(doc.getElementById('rw-btn').textContent, '回退');
        assert.equal(doc.getElementById('rw-before').textContent, '回退至此之前');

        if (traditional) {
            assert.equal(doc.getElementById('pairing-code').textContent, '10 位數配對碼');
            assert.equal(doc.getElementById('best-of-n-rc').textContent, '遠端控制對話不支援 Best of N 模式。');
            assert.equal(doc.getElementById('voice-limit').textContent, '已達每日語音聽寫上限，請稍後再試。');
            assert.equal(doc.getElementById('display-lang').textContent, '應用程式介面的顯示語言');
            assert.equal(doc.getElementById('browser-unavail').textContent, '瀏覽器操作無法使用');
            assert.equal(doc.getElementById('mp-framer').textContent, '使用 Framer 設計、更新並發布網站');
            assert.equal(doc.getElementById('mp-alize').textContent, '檢索、閱讀並引用來自歐盟、盧森堡、比利時、西班牙與法國的官方法規、判例法與監管文本。');
            assert.match(doc.getElementById('mp-cad').textContent, /即時 3D 檢視器建構 3D CAD 模型/);
            assert.equal(doc.getElementById('dyn-more').textContent, '另外 +3 項（顯示全部）');
            assert.equal(doc.getElementById('dyn-lines').textContent, '還有 5 行');
            assert.equal(doc.getElementById('dyn-conflicts').textContent, '2 項衝突');
            assert.equal(doc.getElementById('dyn-invites').textContent, '4 則邀請');
            assert.equal(doc.getElementById('dyn-plugins').textContent, '3 個外掛程式');
            assert.equal(doc.getElementById('dyn-files').textContent, '12 個檔案已變更');
            assert.equal(doc.getElementById('dyn-pushed').textContent, '已推送 2 筆提交至 main。');
            assert.equal(doc.getElementById('dyn-trust').textContent, '信任 MyProj 中的資料夾？');
            assert.equal(doc.getElementById('dyn-install').textContent, '安裝資料夾「/tmp/foo」已在使用中');
            assert.equal(doc.getElementById('dyn-expires').textContent, '每月上限 · 到期日：Dec 31（剩餘 5 天）');
            assert.match(doc.getElementById('credits-split').textContent, /您可以在此檢視目前的 AI 點數：.*。$/);
            assert.equal(doc.getElementById('ctx-auth').textContent, '身分驗證');
            assert.equal(doc.getElementById('ctx-dictation').textContent, '語音聽寫');
            assert.equal(doc.getElementById('ctx-confirm').textContent, '確認');
            assert.equal(doc.getElementById('ctx-relaunch').textContent, '重新啟動');
            assert.equal(doc.getElementById('ctx-snoozed').textContent, '已延後');
            assert.equal(doc.getElementById('ctx-unverified').textContent, '未驗證');
            assert.equal(doc.getElementById('ctx-granted').textContent, '已授權');
            assert.equal(doc.getElementById('ctx-collapse').textContent, '收合');
            assert.equal(doc.getElementById('ctx-team-member').textContent, '成員');
            assert.equal(doc.getElementById('ctx-private').textContent, '私人');
            assert.equal(doc.getElementById('ctx-shared').textContent, '共用');
            assert.equal(doc.getElementById('inv-admin').textContent, '管理員');
            assert.equal(doc.getElementById('inv-member').textContent, '成員');
            assert.equal(doc.getElementById('inv-by').textContent, '邀請人：@');
            assert.equal(doc.getElementById('inv-dec').textContent, '正在拒絕…');
            assert.equal(doc.getElementById('inv-join').textContent, '正在加入…');
        } else {
            assert.equal(doc.getElementById('pairing-code').textContent, '10 位配对码');
            assert.equal(doc.getElementById('best-of-n-rc').textContent, '远程控制会话不支持 Best of N 模式。');
            assert.equal(doc.getElementById('voice-limit').textContent, '已达到每日语音听写上限。请稍后重试。');
            assert.equal(doc.getElementById('display-lang').textContent, '应用程序界面的显示语言');
            assert.equal(doc.getElementById('browser-unavail').textContent, '浏览器操作不可用');
            assert.equal(doc.getElementById('mp-framer').textContent, '使用 Framer 设计、更新并发布网站');
            assert.equal(doc.getElementById('mp-alize').textContent, '检索、阅读并引用来自欧盟、卢森堡、比利时、西班牙与法国的官方法规、判例法及监管文本。');
            assert.match(doc.getElementById('mp-cad').textContent, /实时 3D 查看器构建 3D CAD 模型/);
            assert.equal(doc.getElementById('dyn-more').textContent, '另外 +3 项（显示全部）');
            assert.equal(doc.getElementById('dyn-lines').textContent, '还有 5 行');
            assert.equal(doc.getElementById('dyn-conflicts').textContent, '2 个冲突');
            assert.equal(doc.getElementById('dyn-invites').textContent, '4 条邀请');
            assert.equal(doc.getElementById('dyn-plugins').textContent, '3 个插件');
            assert.equal(doc.getElementById('dyn-files').textContent, '12 个文件已更改');
            assert.equal(doc.getElementById('dyn-pushed').textContent, '已推送 2 个提交到 main。');
            assert.equal(doc.getElementById('dyn-trust').textContent, '信任 MyProj 中的文件夹？');
            assert.equal(doc.getElementById('dyn-install').textContent, '安装文件夹“/tmp/foo”已被使用');
            assert.equal(doc.getElementById('dyn-expires').textContent, '每月限额 · 过期时间：Dec 31（剩余 5 天）');
            assert.match(doc.getElementById('credits-split').textContent, /您可以在此查看当前的 AI 额度：.*。$/);
            assert.equal(doc.getElementById('ctx-auth').textContent, '身份验证');
            assert.equal(doc.getElementById('ctx-dictation').textContent, '语音听写');
            assert.equal(doc.getElementById('ctx-confirm').textContent, '确认');
            assert.equal(doc.getElementById('ctx-relaunch').textContent, '重新启动');
            assert.equal(doc.getElementById('ctx-snoozed').textContent, '已延后');
            assert.equal(doc.getElementById('ctx-unverified').textContent, '未验证');
            assert.equal(doc.getElementById('ctx-granted').textContent, '已授权');
            assert.equal(doc.getElementById('ctx-collapse').textContent, '收起');
            assert.equal(doc.getElementById('ctx-team-member').textContent, '成员');
            assert.equal(doc.getElementById('ctx-private').textContent, '私密');
            assert.equal(doc.getElementById('ctx-shared').textContent, '共享');
            assert.equal(doc.getElementById('inv-admin').textContent, '管理员');
            assert.equal(doc.getElementById('inv-member').textContent, '成员');
            assert.equal(doc.getElementById('inv-by').textContent, '邀请人：@');
            assert.equal(doc.getElementById('inv-dec').textContent, '正在拒绝…');
            assert.equal(doc.getElementById('inv-join').textContent, '正在加入…');
        }

        // Strict isolation: plain contextual words outside scoped containers stay English
        assert.equal(doc.getElementById('iso-auth').textContent, 'Authentication');
        assert.equal(doc.getElementById('iso-dictation').textContent, 'Dictation');
        assert.equal(doc.getElementById('iso-confirm').textContent, 'Confirmation');
        assert.equal(doc.getElementById('iso-relaunch').textContent, 'Relaunch');
        assert.equal(doc.getElementById('iso-snoozed').textContent, 'Snoozed');
        assert.equal(doc.getElementById('iso-tomorrow').textContent, 'Tomorrow');
        assert.equal(doc.getElementById('iso-unverified').textContent, 'Unverified');
        assert.equal(doc.getElementById('iso-granted').textContent, 'Granted');
        assert.equal(doc.getElementById('iso-mentioned').textContent, 'Mentioned');
        assert.equal(doc.getElementById('iso-collapse').textContent, 'Collapse');
        assert.equal(doc.getElementById('iso-member').textContent, 'Member');
        assert.equal(doc.getElementById('iso-private').textContent, 'Private');
        assert.equal(doc.getElementById('iso-shared').textContent, 'Shared');
        assert.equal(doc.getElementById('iso-admin').textContent, 'Admin');
        assert.equal(doc.getElementById('iso-rewind').textContent, 'Rewind');
    }
});

test('extractUiStringsFromI18nCatalog extracts plain and placeholder messages and skips ICU plural blocks', () => {
    const catalog = {
        plain: { message: 'Display language for the application interface' },
        tpl: { message: 'Open $START_LINK$Settings$END_LINK$ for $COUNT$ items' },
        icu: { message: '{COUNT, plural, =1 {1 item} other {# items}}' },
        bad: { message: 'not ui' }
    };
    const out = extractUiStringsFromI18nCatalog(catalog);
    assert.ok(out.get('Display language for the application interface')?.has('i18n:plain'));
    assert.ok(out.get('Open Settings for {0} items')?.has('i18n:tpl'));
    assert.equal(out.has('{COUNT, plural, =1 {1 item} other {# items}}'), false);
    assert.equal(out.has('not ui'), false);
});
