'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const repo = path.resolve(__dirname, '..');
const { readAsarLayout } = require('../src/asar_patcher');
const watcher = require('../auto_localize_watcher');

function countLoneLf(buf) {
    let count = 0;
    for (let i = 0; i < buf.length; i++) {
        if (buf[i] === 0x0a && (i === 0 || buf[i - 1] !== 0x0d)) count++;
    }
    return count;
}

function hasUtf8Bom(buf) {
    return buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
}

test('Windows .bat files are pure ASCII with strict CRLF, no BOM, and safe cmd patterns', () => {
    const batFiles = fs.readdirSync(repo).filter(f => f.toLowerCase().endsWith('.bat'));
    assert.deepEqual(batFiles.sort(), [
        '點兩下卸載Windows背景守護.bat',
        '點兩下安裝Windows背景守護.bat',
        '點兩下安裝繁體中文.bat',
        '點兩下還原官方英文.bat'
    ], 'Expected exactly the 4 Traditional Chinese .bat launchers');

    const commandFiles = fs.readdirSync(repo).filter(f => f.toLowerCase().endsWith('.command'));
    assert.deepEqual(commandFiles.sort(), [
        '點兩下卸載macOS背景守護.command',
        '點兩下安裝macOS背景守護.command',
        '點兩下安裝繁體中文.command',
        '點兩下還原官方英文.command'
    ], 'Expected exactly the 4 Traditional Chinese .command launchers');

    for (const file of batFiles) {
        const buf = fs.readFileSync(path.join(repo, file));
        const text = buf.toString('ascii');
        assert.equal(hasUtf8Bom(buf), false, `${file} must NOT have UTF-8 BOM`);
        assert.equal(countLoneLf(buf), 0, `${file} must use CRLF everywhere (no lone LF)`);
        for (let i = 0; i < buf.length; i++) {
            assert.ok(buf[i] <= 0x7f, `${file} contains non-ASCII byte 0x${buf[i].toString(16)} at offset ${i}`);
        }
        assert.match(text, /chcp 65001 >nul/i, `${file} must switch console to UTF-8`);
        assert.match(text, /cd \/d "%~dp0"/i, `${file} must cd to its directory with quotes`);
        assert.match(text, /%ProgramFiles%\\nodejs\\node\.exe/i, `${file} must probe standard Node.js path`);
        assert.match(text, /goto :check_node_ver/i, `${file} should use goto labels instead of fragile parenthesized blocks`);
        assert.doesNotMatch(text, /ExecutionPolicy|powershell|npm ci/i, `${file} must not run PowerShell Bypass or npm ci`);
    }
});

test('Windows .ps1 files have UTF-8 BOM, strict CRLF, zero 4-byte Emojis, and no remote dropper patterns', () => {
    const ps1Files = fs.readdirSync(repo).filter(f => f.toLowerCase().endsWith('.ps1'));
    assert.deepEqual(ps1Files.sort(), ['install_windows_autowatcher.ps1', 'uninstall_windows_autowatcher.ps1']);

    for (const file of ps1Files) {
        const buf = fs.readFileSync(path.join(repo, file));
        assert.equal(hasUtf8Bom(buf), true, `${file} must have UTF-8 BOM for PowerShell 5.1`);
        assert.equal(countLoneLf(buf), 0, `${file} must use strict CRLF`);
        const text = buf.slice(3).toString('utf8');
        assert.equal(/[\u{10000}-\u{10FFFF}]/u.test(text), false, `${file} must not contain 4-byte Emojis`);
        assert.doesNotMatch(text, /Invoke-WebRequest|Expand-Archive|irm\s|iex\b|ExecutionPolicy|npm ci/i, `${file} must not download/extract remote archives`);
    }
});

test('macOS .command and .sh files use strict LF and valid bash syntax', () => {
    const unixScripts = fs.readdirSync(repo).filter(f => f.endsWith('.command') || f.endsWith('.sh'));
    assert.deepEqual(unixScripts.sort(), [
        'install_macos_autowatcher.sh',
        'uninstall_macos_autowatcher.sh',
        '點兩下卸載macOS背景守護.command',
        '點兩下安裝macOS背景守護.command',
        '點兩下安裝繁體中文.command',
        '點兩下還原官方英文.command'
    ], 'Expected exactly the 4 Traditional Chinese .command and 2 .sh scripts');
    for (const file of unixScripts) {
        const full = path.join(repo, file);
        const buf = fs.readFileSync(full);
        assert.equal(buf.includes(0x0d), false, `${file} must NOT contain CR bytes`);
        if (process.platform !== 'win32') {
            const mode = fs.statSync(full).mode;
            assert.ok((mode & 0o111) !== 0, `${file} must have executable permission`);
            const syn = spawnSync('bash', ['-n', full], { encoding: 'utf8' });
            assert.equal(syn.status, 0, `${file} bash -n failed: ${syn.stderr}`);
        }
    }
});

test('.gitattributes enforces CRLF for .bat/.ps1 and LF for .command/.sh', () => {
    const attr = fs.readFileSync(path.join(repo, '.gitattributes'), 'utf8');
    assert.match(attr, /^\*\.bat\s+text\s+eol=crlf/m);
    assert.match(attr, /^\*\.ps1\s+text\s+eol=crlf/m);
    assert.match(attr, /^\*\.command\s+text\s+eol=lf/m);
    assert.match(attr, /^\*\.sh\s+text\s+eol=lf/m);
});

test('localization_engine.js removes AV-trigger proxy DLL strings and blind taskkill', () => {
    const engineSrc = fs.readFileSync(path.join(repo, 'localization_engine.js'), 'utf8');
    assert.doesNotMatch(engineSrc, /version\.dll|dbghelp\.dll|proxy_config/);
    assert.doesNotMatch(engineSrc, /else if \(process\.platform === 'win32'\)\s*\{\s*try\s*\{\s*child_process\.execSync\('taskkill/);
});

test('watcher Windows candidate discovery handles LOCALAPPDATA, Program Files, x86, drive roots, spaces & CJK', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-win-cand-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));

    const localApp = path.join(root, 'Users', '王 小明', 'AppData', 'Local');
    const progX86 = path.join(root, 'Program Files (x86)');
    const ideDir = path.join(localApp, 'Programs', 'Antigravity IDE');
    const customDir = path.join(root, 'Custom Path With 空白', 'Antigravity');

    fs.mkdirSync(path.join(ideDir, 'resources'), { recursive: true });
    fs.writeFileSync(path.join(ideDir, 'resources', 'app.asar'), 'stub');
    fs.mkdirSync(path.join(customDir, 'resources'), { recursive: true });
    fs.writeFileSync(path.join(customDir, 'resources', 'app.asar'), 'stub');

    const candidates = watcher.getWindowsAppCandidates({
        env: {
            LOCALAPPDATA: localApp,
            ProgramFiles: path.join(root, 'Program Files'),
            'ProgramFiles(x86)': progX86,
            ANTIGRAVITY_HOME: customDir
        },
        includeRegistry: false
    });
    assert.ok(candidates.includes(customDir));
    assert.ok(candidates.includes(path.join(localApp, 'Programs', 'antigravity')));
    assert.ok(candidates.includes(ideDir));
    assert.ok(candidates.includes(path.join(progX86, 'Antigravity')));

    const resolvedCustom = watcher.getAppInfo({
        platform: 'win32',
        env: { ANTIGRAVITY_HOME: customDir, LOCALAPPDATA: localApp },
        includeRegistry: false
    });
    assert.equal(resolvedCustom.appPath, customDir);

    const resolvedIde = watcher.getAppInfo({
        platform: 'win32',
        env: { LOCALAPPDATA: localApp },
        includeRegistry: false
    });
    assert.equal(resolvedIde.appPath, ideDir);
});

test('watcher Windows Task Scheduler XML installer/uninstaller handles spaces, CJK, &, UTF-16LE BOM & cleanup', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-win-task-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));

    const disableFlag = path.join(root, '.disable_autowatcher');
    fs.writeFileSync(disableFlag, 'disabled\n');
    fs.mkdirSync(path.join(root, 'scripts'));
    fs.copyFileSync(path.join(repo, 'scripts', 'run_windows_watcher_hidden.js'), path.join(root, 'scripts', 'run_windows_watcher_hidden.js'));

    const calls = [];
    let writtenXmlBuf = null;
    let writtenXmlPath = null;
    const fakeExec = (bin, args, options) => {
        calls.push({ bin, args, options });
        if (path.win32.basename(bin) === 'wscript.exe') {
            throw Object.assign(new Error('probe sentinel'), { status: 37 });
        }
        return '';
    };

    const nodePath = 'C:\\Program Files\\nodejs\\node.exe';
    const scriptPath = 'C:\\Users\\測試 & 使用者\\Desktop\\antigravity2-TW\\auto_localize_watcher.js';
    const installRes = watcher.installWindowsTask({
        nodePath,
        scriptPath,
        baseDir: root,
        runLevel: 'HighestAvailable',
        env: { SystemRoot: 'C:\\Windows' },
        onXmlWritten: (xmlPath, buf) => {
            writtenXmlPath = xmlPath;
            writtenXmlBuf = buf;
        },
        execFileSyncFn: fakeExec
    });

    assert.equal(fs.existsSync(disableFlag), false, 'Installing task should clear .disable_autowatcher');
    assert.ok(writtenXmlPath && !fs.existsSync(writtenXmlPath), 'Temp XML file must be cleaned up after schtasks');
    assert.ok(writtenXmlBuf && writtenXmlBuf[0] === 0xff && writtenXmlBuf[1] === 0xfe, 'XML must have UTF-16LE BOM for schtasks /XML');
    const decodedXml = writtenXmlBuf.slice(2).toString('utf16le');
    assert.match(decodedXml, /^<\?xml version="1\.0" encoding="UTF-16"\?>\r\n/);
    assert.match(decodedXml, /<Interval>PT5M<\/Interval>/);
    assert.doesNotMatch(decodedXml, /<LogonTrigger>/, 'Standard Windows users must not hit Access Denied from LogonTrigger');
    assert.match(decodedXml, /<LogonType>InteractiveToken<\/LogonType>/);
    assert.match(decodedXml, /<RunLevel>LeastPrivilege<\/RunLevel>/, 'Persistent tasks must not run elevated code from a writable checkout');
    assert.match(decodedXml, /<Command>C:\\Windows\\System32\\wscript\.exe<\/Command>/i);
    assert.match(decodedXml, /<Arguments>\/\/B \/\/Nologo &quot;C:\\Users\\測試 &amp; 使用者\\Desktop\\antigravity2-TW\\scripts\\run_windows_watcher_hidden\.js&quot; &quot;C:\\Program Files\\nodejs\\node\.exe&quot;<\/Arguments>/);
    assert.match(decodedXml, /<WorkingDirectory>C:\\Users\\測試 &amp; 使用者\\Desktop\\antigravity2-TW<\/WorkingDirectory>/);

    const directXml = watcher.buildWindowsTaskXml({ nodePath, scriptPath, hidden: false, runLevel: 'HighestAvailable', env: { SystemRoot: 'C:\\Windows' } });
    assert.match(directXml, /<Command>C:\\Windows\\System32\\wscript\.exe<\/Command>/i);
    assert.match(directXml, /<RunLevel>LeastPrivilege<\/RunLevel>/);
    assert.throws(() => watcher.buildWindowsTaskXml({ nodePath, scriptPath: scriptPath.replace('Desktop', '%TEMP%') }), /%/);
    assert.throws(() => watcher.buildWindowsTaskXml({ nodePath: 'node.exe', scriptPath }), /絕對路徑/);

    const hiddenWrapper = fs.readFileSync(path.join(repo, 'scripts', 'run_windows_watcher_hidden.js'), 'utf8');
    assert.match(hiddenWrapper, /WScript\.Shell/);
    assert.match(hiddenWrapper, /shell\.Run\(.*?,\s*0,\s*true\)/);
    assert.match(hiddenWrapper, /auto_localize_watcher\.js/);
    assert.doesNotMatch(hiddenWrapper, /powershell|cmd\.exe|Invoke-WebRequest|irm\s|iex\b/i);

    const runCalls = [];
    const quitCodes = [];
    const execHiddenWrapper = (argv, existingFiles, childResult = 0, launchError = false) => {
        const ctx = {
            ActiveXObject: function(progId) {
                if (progId === 'Scripting.FileSystemObject') {
                    return {
                        GetParentFolderName: p => path.win32.dirname(p),
                        BuildPath: (a, b) => path.win32.join(a, b),
                        GetFileName: p => path.win32.basename(p),
                        FileExists: p => existingFiles.has(p)
                    };
                }
                if (progId === 'WScript.Shell') {
                    return {
                        Run: (cmd, style, wait) => {
                            runCalls.push({ cmd, style, wait });
                            if (launchError) throw new Error('blocked');
                            return childResult;
                        }
                    };
                }
                throw new Error('Unexpected ActiveXObject: ' + progId);
            },
            WScript: {
                ScriptFullName: path.win32.join(path.win32.dirname(scriptPath), 'scripts', 'run_windows_watcher_hidden.js'),
                Arguments: Object.assign({ length: argv.length, Item: i => argv[i] }),
                Quit: code => {
                    quitCodes.push(code);
                    throw new Error('WScriptQuit:' + code);
                }
            }
        };
        try { vm.runInNewContext(hiddenWrapper, ctx); } catch (e) {
            if (!String(e.message).startsWith('WScriptQuit:')) throw e;
        }
    };
    const files = new Set([nodePath, scriptPath]);
    execHiddenWrapper([nodePath], files);
    assert.deepEqual(runCalls, [{ cmd: `"${nodePath}" "${scriptPath}"`, style: 0, wait: true }]);
    assert.deepEqual(quitCodes, [0]);

    execHiddenWrapper(['C:\\Windows\\System32\\cmd.exe'], files);
    execHiddenWrapper([nodePath, 'C:\\other\\auto_localize_watcher.js'], files);
    execHiddenWrapper(['C:\\%TEMP%\\node.exe'], files);
    execHiddenWrapper(['"' + nodePath + '"'], files);
    execHiddenWrapper(['node.exe'], files);
    execHiddenWrapper([nodePath], new Set([nodePath]));
    assert.equal(runCalls.length, 1, 'Invalid or missing paths must not launch anything');
    assert.deepEqual(quitCodes, [0, 2, 2, 2, 2, 2, 2]);
    execHiddenWrapper([nodePath], files, 23);
    execHiddenWrapper([nodePath], files, '0');
    execHiddenWrapper([nodePath], files, 0, true);
    execHiddenWrapper([nodePath, '--probe'], files);
    execHiddenWrapper([nodePath, '--probe'], files, 1);
    assert.deepEqual(quitCodes.slice(-5), [23, 4, 3, 37, 5]);
    assert.equal(runCalls[runCalls.length - 2].cmd, `"${nodePath}" --version`);

    assert.equal(calls.length, 3);
    assert.equal(path.win32.basename(calls[0].bin), 'wscript.exe');
    assert.equal(calls[0].args.at(-1), '--probe');
    assert.equal(calls[0].options.timeout, 15000);
    assert.equal(calls[0].options.windowsHide, true);
    assert.equal(calls[1].bin, 'C:\\Windows\\System32\\schtasks.exe');
    assert.equal(calls[1].args[0], '/create');
    assert.equal(calls[1].args[1], '/tn');
    assert.equal(calls[1].args[2], 'AntigravityAutoLocalize');
    assert.equal(calls[1].args[3], '/xml');
    assert.equal(calls[1].args[5], '/f');
    assert.deepEqual(calls[2].args, ['/run', '/tn', 'AntigravityAutoLocalize']);

    // Uninstall when task exists
    const uninstallCalls = [];
    const resExisting = watcher.uninstallWindowsTask({
        baseDir: root,
        execFileSyncFn: (bin, args) => {
            uninstallCalls.push({ bin, args });
            return '';
        }
    });
    assert.equal(resExisting.existed, true);
    assert.equal(resExisting.deleted, true);
    assert.equal(fs.existsSync(disableFlag), true);
    assert.deepEqual(uninstallCalls[0].args, ['/query', '/tn', 'AntigravityAutoLocalize']);
    assert.deepEqual(uninstallCalls[1].args, ['/delete', '/tn', 'AntigravityAutoLocalize', '/f']);

    // Uninstall idempotently when task does not exist
    const resMissing = watcher.uninstallWindowsTask({
        baseDir: root,
        execFileSyncFn: (bin, args) => {
            if (args[0] === '/query') throw new Error('ERROR: The system cannot find the file specified.');
            throw new Error('Should not call /delete when query failed');
        }
    });
    assert.equal(resMissing.existed, false);
    assert.equal(resMissing.deleted, false);
});

test('Windows watcher installer fails closed before registration and preserves disabled state', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-win-preflight-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const flag = path.join(root, '.disable_autowatcher');
    fs.writeFileSync(flag, 'disabled\n');
    const calls = [];
    const options = {
        baseDir: root,
        nodePath: 'C:\\Program Files\\nodejs\\node.exe',
        scriptPath: 'C:\\repo\\auto_localize_watcher.js',
        execFileSyncFn: (bin, args) => { calls.push(args); }
    };
    assert.throws(() => watcher.installWindowsTask(options), /找不到 Windows 背景守護啟動器/);
    assert.equal(calls.length, 0);
    fs.mkdirSync(path.join(root, 'scripts'));
    fs.writeFileSync(path.join(root, 'scripts', 'run_windows_watcher_hidden.js'), 'fixture');
    assert.throws(() => watcher.installWindowsTask(options), /啟動檢查失敗/);
    assert.equal(calls.length, 1);
    for (const err of [{ status: 1 }, { code: 'ETIMEDOUT' }, { code: 'ENOENT' }]) {
        assert.throws(() => watcher.installWindowsTask({
            ...options, execFileSyncFn: (bin, args) => {
                calls.push(args);
                throw Object.assign(new Error('probe failure'), err);
            }
        }), /啟動檢查失敗/);
    }
    assert.equal(calls.length, 4);
    assert.ok(calls.every(args => args.at(-1) === '--probe'));
    assert.equal(fs.readFileSync(flag, 'utf8'), 'disabled\n');
    assert.throws(() => watcher.installWindowsTask({
        ...options, execFileSyncFn: (bin, args) => {
            if (args.at(-1) === '--probe') throw Object.assign(new Error('probe sentinel'), { status: 37 });
            throw new Error('Access is denied');
        }
    }), /Access is denied/);
    assert.equal(fs.readFileSync(flag, 'utf8'), 'disabled\n');
});

test('Windows native WSH launcher starts local Node and propagates exit code in isolated fixture', { skip: process.platform !== 'win32' }, t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag WSH 測試 & (node)-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const scripts = path.join(root, 'scripts');
    fs.mkdirSync(scripts);
    const launcher = path.join(scripts, 'run_windows_watcher_hidden.js');
    fs.copyFileSync(path.join(repo, 'scripts', 'run_windows_watcher_hidden.js'), launcher);
    const evidence = path.join(root, 'ran.txt');
    fs.writeFileSync(path.join(root, 'auto_localize_watcher.js'),
        "require('fs').writeFileSync(require('path').join(__dirname, 'ran.txt'), 'ok'); process.exit(23);");
    const wscript = path.win32.join(process.env.SystemRoot || process.env.WINDIR || 'C:\\Windows', 'System32', 'wscript.exe');
    const run = (...extra) => spawnSync(wscript, ['//B', '//Nologo', launcher, process.execPath, ...extra], {
        cwd: root, stdio: 'ignore', timeout: 15000, windowsHide: true
    });
    const probe = run('--probe');
    assert.ifError(probe.error);
    assert.equal(probe.status, 37);
    assert.equal(fs.existsSync(evidence), false);
    const result = run();
    assert.ifError(result.error);
    assert.equal(result.status, 23);
    assert.equal(fs.readFileSync(evidence, 'utf8'), 'ok');
});

test('stress: CLI interactive brand modes, CJK+space paths, restore, and missing backup guard', async t => {
    const asar = await import('@electron/asar');
    const root = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ag stress 測試 $ path-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));

    const source = path.join(root, 'source');
    const appRoot = path.join(root, 'Antigravity 桌面版');
    const resources = path.join(appRoot, 'resources');
    fs.mkdirSync(path.join(source, 'dist'), { recursive: true });
    fs.mkdirSync(resources, { recursive: true });
    fs.writeFileSync(path.join(source, 'dist', 'preload.js'), '// official preload\n');
    const archive = path.join(resources, 'app.asar');
    await asar.createPackage(source, archive);
    const officialBuf = fs.readFileSync(archive);

    // Case 1: Restore before any backup exists -> must fail cleanly without altering app.asar
    const earlyRestore = spawnSync(
        process.execPath,
        [path.join(repo, 'localization_engine.js'), '--tw', '--huifu', '--no-kill', '--install-dir', appRoot],
        { encoding: 'utf8', timeout: 30000 }
    );
    assert.notEqual(earlyRestore.status, 0);
    assert.deepEqual(fs.readFileSync(archive), officialBuf);

    // Case 2: Interactive selection across modes ('2' hidden, '3' translated, '' default english)
    const cases = [
        { input: '2\n', checkDict: dict => assert.equal(dict.Antigravity, '') },
        { input: '3\n', checkDict: dict => assert.ok(typeof dict.Antigravity === 'string' && dict.Antigravity.length > 0) },
        { input: '\n', checkDict: dict => assert.equal('Antigravity' in dict, false) }
    ];
    for (const tc of cases) {
        const res = spawnSync(
            process.execPath,
            [path.join(repo, 'localization_engine.js'), '--tw', '--interactive', '--no-kill', '--install-dir', appRoot],
            { input: tc.input, encoding: 'utf8', timeout: 30000 }
        );
        assert.equal(res.status, 0, res.stdout + res.stderr);
        const layout = readAsarLayout(archive);
        const preload = layout.files.get('dist/preload.js').body.toString('utf8');
        new vm.Script(preload);
        const m = preload.match(/const map = new Map\(Object\.entries\((\{[\s\S]*?\})\)\);/);
        assert.ok(m, 'dictionary map must exist in injected preload');
        const dict = JSON.parse(m[1]);
        tc.checkDict(dict);
        assert.deepEqual(fs.readFileSync(archive + '.bak'), officialBuf);
    }

    // Case 3: Restore returns byte-for-byte official app.asar
    const restoreRes = spawnSync(
        process.execPath,
        [path.join(repo, 'localization_engine.js'), '--tw', '--huifu', '--no-kill', '--install-dir', appRoot],
        { encoding: 'utf8', timeout: 30000 }
    );
    assert.equal(restoreRes.status, 0, restoreRes.stdout + restoreRes.stderr);
    assert.deepEqual(fs.readFileSync(archive), officialBuf);
});

test('Windows read-only Program Files ACL triggers admin guidance cleanly', () => {
    const script = `
        Object.defineProperty(process, 'platform', { value: 'win32' });
        process.argv = [process.execPath, 'engine', '--tw'];
        const fs = require('fs');
        const origWrite = fs.writeFileSync;
        fs.writeFileSync = function(p, ...args) {
            if (typeof p === 'string' && p.includes('.permission_probe')) {
                const err = new Error('EPERM: operation not permitted, open ' + p);
                err.code = 'EPERM';
                throw err;
            }
            return origWrite.apply(this, [p, ...args]);
        };
        const { ensureWritePermission } = require(${JSON.stringify(path.join(repo, 'localization_engine.js'))});
        ensureWritePermission('C:\\\\Program Files\\\\Antigravity\\\\resources');
    `;
    const run = spawnSync(process.execPath, ['-e', script], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /以系統管理員身分執行/);
});

test('README.md and README_TW.md match repo files, terminology, and runtime promises', () => {
    const readme = fs.readFileSync(path.join(repo, 'README.md'), 'utf8');
    const readmeTw = fs.readFileSync(path.join(repo, 'README_TW.md'), 'utf8');
    assert.equal(readme, readmeTw, 'README.md and README_TW.md must stay synchronized');

    assert.doesNotMatch(readme, /irm\s+https?:\/\/.*\s*\|\s*iex/i, 'Must not promote irm | iex');
    assert.doesNotMatch(readme, /install_windows\.ps1|點兩下還原VSCode擴充官方英文/, 'Must not reference deleted scripts');
    assert.match(readme, /執行期零外部依賴/);

    const referencedScripts = readme.matchAll(/`([^`\n]+\.(?:bat|ps1|command|sh))`/g);
    for (const match of referencedScripts) {
        const scriptName = match[1].replace(/^\.[\\/]/, '');
        assert.ok(fs.existsSync(path.join(repo, scriptName)), `Referenced script must exist in repo: ${scriptName}`);
    }

    // Verify all TW terms promised in README terminology table exist in dicts_tw/*.json values
    const twValues = new Set();
    for (const file of fs.readdirSync(path.join(repo, 'dicts_tw')).filter(f => f.endsWith('.json'))) {
        const data = JSON.parse(fs.readFileSync(path.join(repo, 'dicts_tw', file), 'utf8'));
        for (const v of Object.values(data)) twValues.add(String(v));
    }
    const allTwJoined = Array.from(twValues).join('\n');
    const promisedTerms = [
        '命令選擇區',
        '存放庫',
        '代理',
        '設定排程任務',
        '終端機指令',
        '本機',
        '外掛程式',
        '快速鍵',
        '儲存',
        '重新啟動',
        '存取原則',
        'Token 預算額度已超限',
        '可重複使用',
        '尚無對話記錄',
        '好'
    ];
    for (const term of promisedTerms) {
        assert.ok(allTwJoined.includes(term), `Promised TW term "${term}" must exist in dicts_tw/`);
    }

    assert.ok(fs.existsSync(path.join(repo, 'LICENSE')), 'LICENSE must exist in repository root');
    assert.match(readme, /MIT License/);
    assert.ok(fs.existsSync(path.join(repo, 'AI_INSTALL_GUIDE.md')), 'AI_INSTALL_GUIDE.md must be bundled');
    const aiGuide = fs.readFileSync(path.join(repo, 'AI_INSTALL_GUIDE.md'), 'utf8');
    assert.match(aiGuide, /--no-kill/);
    assert.match(aiGuide, /--install-windows-task/);
    assert.match(aiGuide, /--uninstall-windows-task/);
    assert.match(aiGuide, /--huifu/);
    assert.match(aiGuide, /第一階段：唯讀檢查/);
});

test('v2.33.0 remoteManager, wizardHtml, SVG-only loadingOverlay, and runtime browser/keybinding rules work', () => {
    const patches = require('../src/main_patches');
    const rmSample = `dialog.showMessageBox(parent, { title: 'Choose another SSH config file', buttons: ['Choose Another File…', 'Cancel'] });
    dialog.showMessageBox(win, { title: 'Microphone access', message: \`Allow \${label} to use your microphone?\`, buttons: ['Allow', 'Block'] });
    dialog.showMessageBox(win, { title: 'Shared home directory', buttons: ['Take Over', 'Cancel'] });
    dialog.showMessageBox(win, { title: 'Restart SSH server', message: \`\${label} is running server \${running}; this app is \${expected}. Restart the server now?\`, detail: \`Any \${what} still running on it stops. The server starts again with this app's version.\` });`;
    const rmPatched = patches.patchRemoteManagerJs(rmSample, true);
    assert.ok(rmPatched.includes("title: '選取另一個 SSH 設定檔'"));
    assert.ok(rmPatched.includes("title: '麥克風存取權限'"));
    assert.ok(rmPatched.includes("title: '共用家目錄'"));
    assert.ok(rmPatched.includes("title: '重新啟動 SSH 伺服器'"));

    const wizardSample = `<title>Welcome to Antigravity</title><div class="text">Setting up…</div><h1>Welcome to the new Antigravity!</h1><span>Download the Antigravity IDE</span><button class="btn-primary" id="btn-skip">Explore the new Antigravity</button>`;
    const wizardPatched = patches.patchWizardHtmlJs(wizardSample, true);
    assert.ok(wizardPatched.includes('<title>歡迎使用 Antigravity</title>'));
    assert.ok(wizardPatched.includes('>正在設定…<'));
    assert.ok(wizardPatched.includes('<span>下載 Antigravity IDE</span>'));

    const svgOnlyLoading = 'function getLoadingHtml(){return `<svg class="logo"></svg>`;}';
    assert.equal(patches.patchLoadingOverlayJs(svgOnlyLoading, true), svgOnlyLoading);

    process.argv.push('--tw');
    const { generateJs } = require('../localization_engine');
    const js = generateJs();
    const prefix = js.slice(0, js.indexOf('    const observer ='));
    const context = { Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 } };
    vm.runInNewContext(prefix + '\n globalThis.hooks = { translateNode }; })();', context);
    const { translateNode } = context.hooks;

    for (const [input, expected] of [
        ['Clear Browsing Data?', '要清除瀏覽資料嗎？'],
        ['Cookies by Site', '依網站檢視 Cookie'],
        ['Keybinding Scheme', '快速鍵設定方案'],
        ['No sites match “example.com”.', '找不到符合「example.com」的網站。'],
        ["Couldn't delete cookies for example.com. Try again.", '無法刪除 example.com 的 Cookie，請再試一次。'],
        ['Microphone problem', '麥克風發生問題'],
        ['Unarchive the main conversation to insert', '請先取消封存主對話再插入']
    ]) {
        const node = { nodeType: 3, nodeValue: input };
        translateNode(node);
        assert.equal(node.nodeValue, expected, input);
    }

    const hudSample = `<title>AGY Desktop HUD</title><div id="status">AGY is controlling your Mac</div><button id="stop">Stop</button><button id="resume" title="Let agents use this Mac again. The stopped task does not restart.">Allow again</button><script>end.textContent = 'Stopped'; end.textContent = 'Stop';</script>`;
    const hudPatched = patches.patchComputerHudJs(hudSample, true);
    assert.ok(hudPatched.includes('<title>AGY 桌面監視面板</title>'));
    assert.ok(hudPatched.includes('AGY 正在控制您的 Mac'));
    assert.ok(hudPatched.includes('再次允許</button>'));
    assert.ok(hudPatched.includes("end.textContent = '已停止';"));

    const hudStateSample = `const a = 'You took over — agent stopped'; const b = 'Agent stopped'; const c = 'Agent idle'; const d = \`AGY working in \${name} (background)\`; const e = 'AGY working in the background';`;
    const hudStatePatched = patches.patchComputerHudStateJs(hudStateSample, true);
    assert.ok(hudStatePatched.includes("'您已接管 — 代理已停止'"));
    assert.ok(hudStatePatched.includes("'代理閒置中'"));
    assert.ok(hudStatePatched.includes('`AGY 正在背景操作 ${name}`'));

    const hudAgentsSample = `const text = \`\${(0, overlay_1.overlayDisplayName)(label)} · \${app || 'starting'} · \${stopped ? 'stopped' : paused ? 'paused' : m}\`; const h1 = \`\${working} AGY agents working\`; const h2 = 'Agent stopped'; const h3 = \`\${stopped} agents stopped\`; const h4 = \`\${text} (+\${stopped} stopped)\`;`;
    const hudAgentsPatched = patches.patchComputerHudAgentsJs(hudAgentsSample, true);
    assert.ok(hudAgentsPatched.includes("app || '啟動中'"));
    assert.ok(hudAgentsPatched.includes('`${working} 個 AGY 代理執行中`'));
    assert.ok(hudAgentsPatched.includes('`${text}（+${stopped} 已停止）`'));

    const sshErrSample = `const x = 'The connection was closed before it finished.'; const y = \`Windows SSH hosts aren't supported yet. \${sshArgs_1.LINUX_HOST_NEEDED}\`;`;
    const sshErrPatched = patches.patchSshErrorTextJs(sshErrSample, true);
    assert.ok(sshErrPatched.includes("'連線在完成前即被關閉。'"));
    assert.ok(sshErrPatched.includes('`尚未支援 Windows SSH 主機。${sshArgs_1.LINUX_HOST_NEEDED}`'));

    const discSample = [
        `<html lang="en">`,
        `const BUTTON_LABELS = { reconnect: 'Reconnect', stop: 'Stop Server', close: 'Close', };`,
        `const title = restarting ? 'Restarting…' : connecting ? 'Reconnecting…' : 'Disconnected';`,
        `const heading = restarting ? \`Restarting the Antigravity server on \${host}…\` : connecting ? \`Reconnecting to \${host}…\` : \`Disconnected from \${host}\`;`,
        `const body = restarting ? 'This window opens it again once it has started.' : connecting ? page.serverStopped ? \`Its server on \${host} stopped, and its agents with it.\` : \`Agents keep running on \${host}.\` : page.serverStopped ? \`Its agents on \${host} stopped with it.\` : \`Agents keep running on \${host} unless its server stopped.\`;`
    ].join('\n');
    const discPatchedTw = patches.patchRemoteDisconnectedPageJs(discSample, true);
    assert.ok(discPatchedTw.includes('<html lang="zh-TW">'));
    assert.ok(discPatchedTw.includes("reconnect: '重新連線',"));
    assert.ok(discPatchedTw.includes("stop: '停止伺服器',"));
    assert.ok(discPatchedTw.includes(": '已中斷連線';"));
    const discPatchedSc = patches.patchRemoteDisconnectedPageJs(discSample, false);
    assert.ok(discPatchedSc.includes('<html lang="zh-TW">'), '原生頁面一律宣告 zh-TW');
    assert.ok(discPatchedSc.includes("stop: '停止服务',"));

    const cbSample = [
        `<html lang="en">`,
        `const SIGNED_IN = page('You have successfully authenticated.', 'You can close this tab and return to Antigravity.');`,
        `return page("Sign-in didn't finish", \`Antigravity couldn't reach \${host} to finish signing in. \` +`,
        `'Sign in again from Antigravity.');`,
        `return page("Sign-in didn't finish", \`Antigravity on \${host} couldn't finish signing in (HTTP \${status}). \` +`,
        `'Sign in again from Antigravity.');`
    ].join('\n');
    const cbPatchedTw = patches.patchRemoteSignInCallbackJs(cbSample, true);
    assert.ok(cbPatchedTw.includes('<html lang="zh-TW">'));
    assert.ok(cbPatchedTw.includes('您已成功完成身分驗證。'));
    assert.ok(cbPatchedTw.includes("return page('登入未完成'"));
    // 2.35.1 有兩個頁面以同一句結尾，兩處都要翻譯
    assert.equal(cbPatchedTw.split('請從 Antigravity 重新進行登入。').length - 1, 2);
    assert.ok(!cbPatchedTw.includes('Sign in again from Antigravity.'));

    // 背景守護以已漢化的 app.asar 重建時，updater.js 補丁應保持不變且不印出「找不到插入點」警告
    const updSample = `MenuUpdateStep["CheckForUpdates"] = "Check for Updates";`;
    const updWarnings = [];
    const origWarn = console.warn;
    console.warn = (...args) => updWarnings.push(args.join(' '));
    try {
        const updOnce = patches.patchUpdaterJs(updSample, true);
        assert.ok(updOnce.includes('"檢查更新"'));
        assert.equal(patches.patchUpdaterJs(updOnce, true), updOnce);
    } finally {
        console.warn = origWarn;
    }
    assert.deepEqual(updWarnings, []);

    const capSample = `<title>Browser Stream Capture</title> const err = 'Capture session failed';`;
    const capPatchedTw = patches.patchBrowserStreamCapturePageJs(capSample, true);
    assert.ok(capPatchedTw.includes('<title>瀏覽器串流擷取</title>'));
    assert.ok(capPatchedTw.includes("'擷取工作階段失敗'"));

    const rmNewSample = `buttons: ['Allow', "Don't Allow"], buttons: ['Continue', 'Cancel'], buttons: ['Restart', 'Later'], const what = terminals === 0 ? 'agent or task' : 'agent, task or terminal'; title: 'Shared home directory', message: \`Finish this sign-in on \${entry.label}?\``;
    const rmPatchedTw = patches.patchRemoteManagerJs(rmNewSample, true);
    assert.ok(rmPatchedTw.includes("buttons: ['允許', '不允許']"));
    assert.ok(rmPatchedTw.includes("buttons: ['繼續', '取消']"));
    assert.ok(rmPatchedTw.includes("buttons: ['重新啟動', '稍後']"));
    assert.ok(rmPatchedTw.includes("'代理或任務' : '代理、任務或終端機'"));
    assert.ok(rmPatchedTw.includes('要在 ${entry.label} 上完成此次登入嗎？'));
});

test('macOS elevation calls sudo, env and bash by absolute path, hands root only the system directories (first) and the Node.js directory, and rebuilds PATH in the root phase', { skip: process.platform === 'win32' || (typeof process.getuid === 'function' && process.getuid() === 0) }, t => {
    const unixScripts = fs.readdirSync(repo).filter(f => f.endsWith('.command') || f.endsWith('.sh'));
    for (const file of unixScripts) {
        const text = fs.readFileSync(path.join(repo, file), 'utf8');
        assert.doesNotMatch(text, /PATH=\$PATH/, `${file} 不得把使用者的 PATH 交給 root`);
        assert.doesNotMatch(text, /export PATH="\$PATH:/, `${file} 的 root 階段不得把目錄接在傳入的 PATH 後面`);
        // 以名稱呼叫 sudo 時會先在使用者 PATH 裡找：可寫目錄裡的同名程式能攔下密碼，或在 PATH 生效前以 root 執行
        const code = text.split('\n').filter(line => !/^\s*(#|echo\b)/.test(line));
        for (const line of code) {
            assert.doesNotMatch(line, /(^|[\s;&|(])sudo\s/, `${file} 以名稱呼叫 sudo：${line.trim()}`);
        }
        const elevations = code.filter(line => /^\s*exec \/usr\/bin\/sudo\b/.test(line));
        for (const line of elevations) {
            assert.match(line, /^\s*exec \/usr\/bin\/sudo \/usr\/bin\/env "PATH=\$ROOT_PATH" \/bin\/bash /, `${file}: ${line.trim()}`);
        }
        if (elevations.length > 0) {
            assert.match(text, /ROOT_PATH="\/usr\/bin:\/bin:\/usr\/sbin:\/sbin/, `${file} 的 ROOT_PATH 必須以系統目錄開頭`);
        }
    }
    // 行為：複製腳本、把 /usr/bin/sudo 換成攔截參數的假 sudo；使用者 PATH 最前面的可寫目錄不得出現在交給 root 的 PATH
    const shim = fs.mkdtempSync(path.join(os.tmpdir(), 'ag2tw-sudo-'));
    t.after(() => fs.rmSync(shim, { recursive: true, force: true }));
    const fakeSudo = path.join(shim, 'sudo');
    fs.writeFileSync(fakeSudo, '#!/bin/sh\nprintf "%s\\n" "$@"\n', { mode: 0o755 });
    for (const file of ['點兩下安裝繁體中文.command', '點兩下還原官方英文.command']) {
        const copy = path.join(shim, file);
        fs.writeFileSync(copy, fs.readFileSync(path.join(repo, file), 'utf8').split('/usr/bin/sudo').join(fakeSudo), { mode: 0o755 });
        const run = spawnSync('/bin/bash', [copy], {
            encoding: 'utf8', input: '', timeout: 20000,
            env: { ...process.env, PATH: shim + path.delimiter + process.env.PATH }
        });
        const args = run.stdout.split('\n');
        const pathArg = args.find(a => a.startsWith('PATH='));
        assert.ok(pathArg, `${file} 沒有以 sudo env PATH=… 提權：${run.stdout}${run.stderr}`);
        assert.equal(args[args.indexOf(pathArg) - 1], '/usr/bin/env', `${file} 沒有以 /usr/bin/env 設定 PATH`);
        const dirs = pathArg.slice('PATH='.length).split(':');
        assert.deepEqual(dirs.slice(0, 4), ['/usr/bin', '/bin', '/usr/sbin', '/sbin']);
        assert.equal(dirs.includes(shim), false);
        assert.equal(args[args.indexOf(pathArg) + 1], '/bin/bash');
    }
    // root 階段（含直接以 root 啟動）：傳入的 PATH 只拿來找 node，dirname 等外部程式一律從系統目錄執行；
    // PATH 重建為系統目錄在前、只另加 node 所在目錄
    const marker = path.join(shim, 'dirname-ran');
    fs.writeFileSync(path.join(shim, 'dirname'), `#!/bin/sh\ntouch "${marker}"\n/usr/bin/dirname "$@"\n`, { mode: 0o755 });
    for (const file of ['點兩下安裝繁體中文.command', '點兩下還原官方英文.command']) {
        const text = fs.readFileSync(path.join(repo, file), 'utf8');
        const sanitize = text.split('\n').find(line => line.startsWith('if [ "$EUID" -eq 0 ]; then'));
        assert.ok(sanitize, `${file} 缺少 root 啟動時的 PATH 清理`);
        const start = text.indexOf('ROOT_NODE="$(');
        assert.ok(start > 0 && text.includes('export PATH="/usr/bin:/bin:/usr/sbin:/sbin${ROOT_NODE'), `${file} 缺少 root 階段的 PATH 重建`);
        const fakeNodeDir = fs.mkdtempSync(path.join(shim, 'node-'));
        fs.writeFileSync(path.join(fakeNodeDir, 'node'), '#!/bin/sh\n', { mode: 0o755 });
        const probe = spawnSync('/bin/bash', ['-c', `${sanitize.replace('"$EUID"', '0')}\n${text.slice(start).split('\n').slice(0, 7).join('\n')}\necho "$PATH"`], {
            encoding: 'utf8', timeout: 20000,
            env: { ...process.env, PATH: [shim, fakeNodeDir, '/usr/bin', '/bin'].join(path.delimiter) }
        });
        assert.equal(probe.stdout.trim(), `/usr/bin:/bin:/usr/sbin:/sbin:${fakeNodeDir}`, `${file}: ${probe.stderr}`);
        assert.equal(fs.existsSync(marker), false, `${file} 以 root 執行了傳入 PATH 裡的 dirname`);
    }
});

test('every macOS script started directly as root replaces PATH before running any command', { skip: process.platform === 'win32' }, t => {
    const scripts = ['點兩下安裝繁體中文.command', '點兩下還原官方英文.command', '點兩下安裝macOS背景守護.command',
        '點兩下卸載macOS背景守護.command', 'install_macos_autowatcher.sh', 'uninstall_macos_autowatcher.sh'];
    const shim = fs.mkdtempSync(path.join(os.tmpdir(), 'ag2tw-rootpath-'));
    t.after(() => fs.rmSync(shim, { recursive: true, force: true }));
    const marker = path.join(shim, 'ran');
    for (const tool of ['dirname', 'uname', 'id', 'bash']) {
        fs.writeFileSync(path.join(shim, tool), `#!/bin/sh\ntouch "${marker}"\n`, { mode: 0o755 });
    }
    for (const file of scripts) {
        const lines = fs.readFileSync(path.join(repo, file), 'utf8').split('\n');
        const at = lines.findIndex(line => line.startsWith('if [ "$EUID" -eq 0 ]; then'));
        assert.ok(at > 0, `${file} 缺少 root 啟動時的 PATH 清理`);
        // 清理 PATH 之前只能有 shebang、set 與註解
        for (const line of lines.slice(0, at)) {
            assert.match(line, /^(#.*|set -[a-z]+( [a-z]+)*|\s*)$/, `${file} 在清理 PATH 前執行了：${line}`);
        }
        const probe = spawnSync('/bin/bash', ['-c', `${lines[at].replace('"$EUID"', '0')}\necho "$PATH"\ndirname /a/b >/dev/null`], {
            encoding: 'utf8', timeout: 20000, env: { ...process.env, PATH: [shim, '/usr/bin', '/bin'].join(path.delimiter) }
        });
        assert.equal(probe.stdout.split('\n')[0], '/usr/bin:/bin:/usr/sbin:/sbin', `${file}: ${probe.stderr}`);
        assert.equal(fs.existsSync(marker), false, `${file} 以 root 執行了傳入 PATH 裡的程式`);
    }
});
