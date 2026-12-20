/**
 * Antigravity Reverse-Engineering & Diagnostics Dev Tool
 * 统一多功能诊断开发套件
 * 
 * 用法:
 *   node scripts/dev_tool.js port                                  # 檢查目前 language_server 程序 PID、連接埠與 CSRF 權杖
 *   node scripts/dev_tool.js search <keyword>                      # 在目前執行的 live main.js 中搜尋關鍵字
 *   node scripts/dev_tool.js slice <pos> [len]                     # 檢視 live main.js 指定位置的程式碼片段
 *   node scripts/dev_tool.js scan-marketplace [--update-baseline]  # 掃描本機外掛程式/MCP 市集快取，並與基準及字典比對
 *   node scripts/dev_tool.js scan-ui [--update-baseline]           # 掃描全量介面與懸浮提示詞條，並與版本基準及字典比對
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const http = require('http');
const child_process = require('child_process');
const crypto = require('crypto');

function getLanguageServerCandidates() {
    const candidates = [];
    try {
        if (process.platform === 'win32') {
            const out = child_process.execSync(
                'powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name=\'language_server.exe\'\\" | Select-Object ProcessId, CommandLine | ConvertTo-Json"',
                { encoding: 'utf-8', stdio: 'pipe', timeout: 5000 }
            );
            if (!out || !out.trim()) return candidates;
            let procs = JSON.parse(out.trim());
            if (!Array.isArray(procs)) procs = [procs];

            for (const proc of procs) {
                const pid = Number(proc && proc.ProcessId);
                if (!Number.isInteger(pid) || pid <= 0) continue;
                const cmd = typeof proc.CommandLine === 'string' ? proc.CommandLine : '';
                const csrfMatch = cmd.match(/--csrf_token\s+([a-f0-9-]+)/i);
                const csrfToken = csrfMatch ? csrfMatch[1] : '';
                let ports = [];
                try {
                    const netOut = child_process.execSync(
                        `powershell -NoProfile -Command "Get-NetTCPConnection -OwningProcess ${pid} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty LocalPort"`,
                        { encoding: 'utf-8', stdio: 'pipe', timeout: 5000 }
                    );
                    ports = netOut.trim().split(/\r?\n/).map(p => parseInt(p.trim(), 10)).filter(p => Number.isInteger(p) && p > 0);
                } catch (portErr) {
                    let fallbackOk = false;
                    if (process.platform === 'linux') {
                        try {
                            const ssOut = child_process.execSync('ss -H -ltnp', { encoding: 'utf-8', stdio: 'pipe', timeout: 5000 });
                            const pidToken = `pid=${pid},`;
                            const pidTokenEnd = `pid=${pid})`;
                            for (const ssLine of ssOut.split(/\r?\n/)) {
                                if (!ssLine.includes(pidToken) && !ssLine.includes(pidTokenEnd)) continue;
                                const cols = ssLine.trim().split(/\s+/);
                                const localAddr = cols[3] || '';
                                const portMatch = localAddr.match(/:(\d+)$/);
                                if (portMatch) {
                                    const portNum = parseInt(portMatch[1], 10);
                                    if (Number.isInteger(portNum) && portNum > 0 && !ports.includes(portNum)) ports.push(portNum);
                                }
                            }
                            fallbackOk = true;
                        } catch (_ssErr) {}
                    }
                    if (!fallbackOk) {
                        console.warn(`[!] 查詢程序 ${pid} 監聽連接埠失敗: ${portErr.message}`);
                    }
                }
                candidates.push({ pid, csrfToken, ports, cmd });
            }
        } else {
            const psOut = child_process.execSync('ps -ww -ax -o pid=,command=', { encoding: 'utf-8', stdio: 'pipe', timeout: 5000 });
            const lines = psOut.split(/\r?\n/).filter(l => l.includes('language_server') && (l.includes('--csrf_token') || l.includes('--https_server_port') || l.includes('--override_ide_name antigravity')));
            for (const line of lines) {
                const m = line.trim().match(/^(\d+)\s+(.+)$/);
                if (!m) continue;
                const pid = parseInt(m[1], 10);
                if (!Number.isInteger(pid) || pid <= 0) continue;
                const cmd = m[2];
                const csrfMatch = cmd.match(/--csrf_token\s+([a-f0-9-]+)/i);
                const csrfToken = csrfMatch ? csrfMatch[1] : '';
                const ports = [];
                try {
                    const lsofOut = child_process.execSync(`lsof -nP -iTCP -sTCP:LISTEN -a -p ${pid}`, { encoding: 'utf-8', stdio: 'pipe', timeout: 5000 });
                    for (const pm of lsofOut.matchAll(/:(\d+)\s+\(LISTEN\)/g)) {
                        const portNum = parseInt(pm[1], 10);
                        if (Number.isInteger(portNum) && portNum > 0 && !ports.includes(portNum)) ports.push(portNum);
                    }
                } catch (portErr) {
                    let fallbackOk = false;
                    if (process.platform === 'linux') {
                        try {
                            const ssOut = child_process.execSync('ss -H -ltnp', { encoding: 'utf-8', stdio: 'pipe', timeout: 5000 });
                            const pidToken = `pid=${pid},`;
                            const pidTokenEnd = `pid=${pid})`;
                            for (const ssLine of ssOut.split(/\r?\n/)) {
                                if (!ssLine.includes(pidToken) && !ssLine.includes(pidTokenEnd)) continue;
                                const cols = ssLine.trim().split(/\s+/);
                                const localAddr = cols[3] || '';
                                const portMatch = localAddr.match(/:(\d+)$/);
                                if (portMatch) {
                                    const portNum = parseInt(portMatch[1], 10);
                                    if (Number.isInteger(portNum) && portNum > 0 && !ports.includes(portNum)) ports.push(portNum);
                                }
                            }
                            fallbackOk = true;
                        } catch (_ssErr) {}
                    }
                    if (!fallbackOk) {
                        console.warn(`[!] 查詢程序 ${pid} 監聽連接埠失敗: ${portErr.message}`);
                    }
                }
                candidates.push({ pid, csrfToken, ports, cmd });
            }
        }
    } catch (e) {
        console.warn(`[!] 枚举 language_server 进程失败: ${e.message}`);
    }
    return candidates;
}

async function probeMainJs(url, isHttps, timeoutMs = 1500) {
    const client = isHttps ? https : http;
    const opts = isHttps ? { rejectUnauthorized: false, timeout: timeoutMs } : { timeout: timeoutMs };
    return new Promise(resolve => {
        const req = client.get(url, opts, res => {
            res.on('error', () => resolve(false));
            res.resume();
            resolve(res.statusCode === 200);
        });
        req.on('error', () => resolve(false));
        req.on('timeout', () => { req.destroy(); resolve(false); });
    });
}

async function findWebPort(ports) {
    for (const port of ports) {
        if (await probeMainJs(`https://127.0.0.1:${port}/main.js`, true)) {
            return { port, protocol: 'https' };
        }
        if (await probeMainJs(`http://127.0.0.1:${port}/main.js`, false)) {
            return { port, protocol: 'http' };
        }
    }
    return null;
}

async function findActiveLanguageServer() {
    const candidates = getLanguageServerCandidates();
    if (candidates.length === 0) return null;
    for (const info of candidates) {
        const web = await findWebPort(info.ports);
        if (web) return { info, httpsPort: web.port, protocol: web.protocol, origin: `${web.protocol}://127.0.0.1:${web.port}` };
    }
    return { info: candidates[0], httpsPort: null, protocol: null, origin: null };
}

function fetchUrl(url, timeoutMs = 15000) {
    const isHttps = url.startsWith('https://');
    const client = isHttps ? https : http;
    const opts = isHttps ? { rejectUnauthorized: false, timeout: timeoutMs } : { timeout: timeoutMs };
    return new Promise((resolve, reject) => {
        const req = client.get(url, opts, res => {
            if (res.statusCode !== 200) {
                res.resume();
                return reject(new Error(`HTTP ${res.statusCode} (${url})`));
            }
            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('error', reject);
            res.on('aborted', () => reject(new Error(`响应中断 (${url})`)));
            res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
        });
        req.on('timeout', () => req.destroy(new Error(`请求超时 (${timeoutMs}ms): ${url}`)));
        req.on('error', reject);
    });
}

function postJsonRpc(url, csrfToken, payload, timeoutMs = 8000) {
    const reqBody = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const isHttps = url.startsWith('https://');
    const client = isHttps ? https : http;
    return new Promise((resolve, reject) => {
        const reqOpts = {
            method: 'POST',
            timeout: timeoutMs,
            headers: {
                'content-type': 'application/json',
                'x-codeium-csrf-token': csrfToken
            }
        };
        if (isHttps) reqOpts.rejectUnauthorized = false;
        const req = client.request(url, reqOpts, res => {
            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('error', reject);
            res.on('aborted', () => reject(new Error(`RPC 响应中断 (${url})`)));
            res.on('end', () => {
                const raw = Buffer.concat(chunks).toString('utf-8');
                if (res.statusCode !== 200) {
                    return reject(new Error(`RPC 返回 HTTP ${res.statusCode}: ${raw}`));
                }
                try {
                    resolve(JSON.parse(raw));
                } catch (e) {
                    reject(new Error(`RPC 响应 JSON 解析失败: ${e.message}`));
                }
            });
        });
        req.on('timeout', () => req.destroy(new Error(`RPC 请求超时 (${timeoutMs}ms): ${url}`)));
        req.on('error', reject);
        req.write(reqBody);
        req.end();
    });
}

async function requireActiveServer({ requireCsrf = false } = {}) {
    const active = await findActiveLanguageServer();
    if (!active) {
        console.error('[!] 未检测到正在运行的 language_server.exe。请先启动 Antigravity 客户端！');
        process.exitCode = 1;
        return null;
    }
    if (!active.httpsPort) {
        console.error('[!] 无法探测到 language_server 的 HTTPS 端口。');
        process.exitCode = 1;
        return null;
    }
    if (requireCsrf && !active.info.csrfToken) {
        console.error('[!] 未能解析 CSRF Token');
        process.exitCode = 1;
        return null;
    }
    return active;
}

function loadDictNormalizedKeys(dictsDir, { lowercase = false, strict = false } = {}) {
    const keySet = new Set();
    const lowerSet = new Set();
    let hasError = false;
    if (!fs.existsSync(dictsDir)) return { exists: false, keySet, lowerSet, hasError };

    for (const f of fs.readdirSync(dictsDir).filter(x => x.endsWith('.json'))) {
        try {
            const data = JSON.parse(fs.readFileSync(path.join(dictsDir, f), 'utf8'));
            if (!data || typeof data !== 'object' || Array.isArray(data)) {
                throw new Error('词典根节点必须为 JSON 对象');
            }
            for (const k of Object.keys(data)) {
                const nk = normalizeUiText(k);
                keySet.add(nk);
                if (lowercase) lowerSet.add(nk.toLowerCase());
            }
        } catch (e) {
            console.warn(`[!] 读取词典 ${f} 失败: ${e.message}`);
            hasError = true;
            if (strict) throw e;
        }
    }
    return { exists: true, keySet, lowerSet, hasError };
}

async function cmdPort() {
    const active = await findActiveLanguageServer();
    if (!active) {
        console.error('[!] 未检测到正在运行的 language_server.exe 进程。');
        process.exitCode = 1;
        return;
    }
    const { info, httpsPort, origin } = active;
    console.log(`[+] 检测到 language_server.exe (PID: ${info.pid})`);
    console.log(`[+] 监听端口列表: ${info.ports.join(', ')}`);
    console.log(`[+] CSRF 令牌: ${info.csrfToken || '未找到'}`);

    if (httpsPort) {
        console.log(`[+] Live Web/SPA 端口: ${origin || `https://127.0.0.1:${httpsPort}`}`);
    } else {
        console.log(`[-] 未能连接至任何 HTTPS/HTTP Web 端口`);
        process.exitCode = 1;
    }
}

async function cmdSearch(keyword, contextLen = 300) {
    if (!keyword) {
        console.error('用法: node scripts/dev_tool.js search <keyword> [contextLen]');
        process.exitCode = 1;
        return;
    }
    const clen = Number(contextLen);
    if (!Number.isInteger(clen) || clen < 0) {
        console.error(`用法: contextLen 必须为非负整数 (收到: ${contextLen})`);
        process.exitCode = 1;
        return;
    }
    const active = await requireActiveServer();
    if (!active) return;
    const { httpsPort } = active;
    const baseUrl = active.origin || `https://127.0.0.1:${httpsPort}`;

    console.log(`[*] 正在从 ${baseUrl}/main.js 下载并搜索: "${keyword}"...`);
    const js = await fetchUrl(`${baseUrl}/main.js`);
    console.log(`[*] main.js 大小: ${(js.length / 1024 / 1024).toFixed(2)} MB`);

    let matchCount = 0;
    let idx = 0;
    while ((idx = js.indexOf(keyword, idx)) !== -1) {
        matchCount++;
        console.log(`\n=================== 匹配项 #${matchCount} (位置: ${idx}) ===================`);
        const start = Math.max(0, idx - clen);
        const end = Math.min(js.length, idx + keyword.length + clen);
        console.log(js.slice(start, end));
        idx += keyword.length;
    }

    console.log(`\n[*] 搜索完毕，共找到 ${matchCount} 处匹配。`);
}

async function cmdSlice(startPos, length = 500) {
    const start = Number(startPos);
    const len = Number(length);
    if (!Number.isInteger(start) || start < 0 || !Number.isInteger(len) || len <= 0) {
        console.error('用法: node scripts/dev_tool.js slice <startPos>=0 [length>0]');
        process.exitCode = 1;
        return;
    }
    const active = await requireActiveServer();
    if (!active) return;

    const baseUrl = active.origin || `https://127.0.0.1:${active.httpsPort}`;
    const js = await fetchUrl(`${baseUrl}/main.js`);
    console.log(js.slice(start, start + len));
}

function getMarketplaceCacheRoot() {
    return path.join(os.homedir(), '.gemini', 'antigravity', 'cache', 'marketplaces');
}

async function cmdScanMarketplace(args = []) {
    const updateBaseline = args.includes('--update-baseline');
    const mpRoot = getMarketplaceCacheRoot();
    if (!fs.existsSync(mpRoot)) {
        console.error(`[!] 找不到本機外掛程式市集快取目錄：${mpRoot}（請先啟動 Antigravity 並開啟一次市集）`);
        process.exitCode = 1;
        return;
    }

    const entries = [];
    const marketplaces = fs.readdirSync(mpRoot, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name)
        .sort();

    for (const mpName of marketplaces) {
        const jsonPath = path.join(mpRoot, mpName, 'marketplace.json');
        if (!fs.existsSync(jsonPath)) continue;
        const catalog = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        const plugins = Array.isArray(catalog.plugins) ? catalog.plugins : [];
        for (const p of plugins) {
            if (!p || !p.name) continue;
            entries.push({
                id: `${mpName}/${p.name}`,
                marketplace: mpName,
                name: p.name,
                displayName: p.displayName || p.name,
                version: p.version || '',
                description: normalizeUiText(p.description || '')
            });
        }
    }

    entries.sort((a, b) => a.id.localeCompare(b.id));
    if (entries.length === 0) {
        console.error(`[!] 本機市集快取中未發現任何外掛程式項目：${mpRoot}`);
        process.exitCode = 1;
        return;
    }

    console.log(`[√] 已從本機快取 (${mpRoot}) 掃描 ${marketplaces.length} 個市集，共 ${entries.length} 個外掛程式/MCP 項目。`);

    const baselinePath = path.join(__dirname, 'marketplace_catalog_baseline.json');
    let baselineReadFailed = false;
    let added = [];
    let removed = [];
    let changed = [];

    if (fs.existsSync(baselinePath)) {
        try {
            const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
            if (!Array.isArray(baseline)) {
                throw new Error('marketplace_catalog_baseline.json 必須為 JSON 陣列');
            }
            const baseMap = new Map(baseline.map(b => [b.id, b]));
            const curMap = new Map(entries.map(e => [e.id, e]));

            added = entries.filter(e => !baseMap.has(e.id));
            removed = baseline.filter(b => !curMap.has(b.id));
            changed = entries.filter(e => {
                const prev = baseMap.get(e.id);
                return prev && normalizeUiText(prev.description || '') !== e.description;
            });

            console.log('\n------------------ 外掛程式/MCP 市集增量對比 ------------------');
            console.log(`目前項目數：${entries.length} | Git 基準數：${baseline.length}`);
            if (added.length === 0 && removed.length === 0 && changed.length === 0) {
                console.log('[√] 與基準清單完全一致，未發現新增、下線或描述變更！');
            } else {
                console.log(`[+] 新增：${added.length} | [~] 描述變更：${changed.length} | [-] 移除：${removed.length}`);
                for (const item of added.slice(0, 30)) console.log(`    + [${item.id}] ${item.displayName}`);
                for (const item of changed.slice(0, 30)) console.log(`    ~ [${item.id}] ${item.displayName}`);
                for (const item of removed.slice(0, 30)) console.log(`    - [${item.id}] ${item.displayName}`);
            }
        } catch (e) {
            baselineReadFailed = true;
            console.warn('[!] 讀取市集基準檔案對比失敗：', e.message);
            process.exitCode = 1;
        }
    } else {
        console.log('\n[i] 尚未建立市集基準檔案 (scripts/marketplace_catalog_baseline.json)。');
    }

    const dictsDir = path.join(__dirname, '..', 'dicts');
    const dictResult = loadDictNormalizedKeys(dictsDir);
    if (dictResult.hasError) {
        process.exitCode = 1;
    }

    let untranslated = [];
    if (dictResult.exists) {
        untranslated = entries.filter(e => e.description && !dictResult.keySet.has(e.description));
        console.log('\n------------------ 外掛程式/MCP 字典覆蓋率檢查 ------------------');
        if (untranslated.length === 0) {
            console.log(`[√] 完整覆蓋！目前全量 ${entries.length} 個外掛程式/MCP 描述皆已收錄於字典！`);
        } else {
            console.log(`[!] 發現 ${untranslated.length} 項外掛程式/MCP 描述尚未在字典中找到翻譯：`);
            for (const m of untranslated.slice(0, 40)) {
                console.log(`    * [${m.id}] ${m.displayName}: ${m.description}`);
            }
            if (untranslated.length > 40) {
                console.log(`    ... 另有 ${untranslated.length - 40} 項`);
            }
        }
    }

    if (added.length > 0 || changed.length > 0 || removed.length > 0 || untranslated.length > 0) {
        const scratchDir = path.join(__dirname, '..', 'scratch');
        fs.mkdirSync(scratchDir, { recursive: true });
        const diffOutPath = path.join(scratchDir, 'marketplace_catalog_diff.json');
        fs.writeFileSync(diffOutPath, JSON.stringify({
            updatedAt: new Date().toISOString().slice(0, 10),
            total: entries.length,
            added,
            changed,
            removed,
            untranslated
        }, null, 2), 'utf8');
        console.log(`[√] 市集差異與未翻譯清單已輸出至：${diffOutPath}`);
    }

    if (updateBaseline) {
        if (baselineReadFailed || dictResult.hasError) {
            throw new Error('偵測到基準或字典讀取異常，已中止 --update-baseline 以保留既有基準檔案');
        }
        fs.writeFileSync(baselinePath, JSON.stringify(entries, null, 2), 'utf8');
        console.log(`\n[√] 已將目前 ${entries.length} 個外掛程式/MCP 項目寫入基準檔案：${baselinePath}`);
    } else {
        console.log('\n提示：翻譯完成後，可加上 --update-baseline 參數將目前市集清單儲存為新的對比基準。');
    }
}

function normalizeUiText(text) {
    if (!text) return '';
    return text.replace(/\s+/g, ' ')
               .trim()
               .replace(/[‘’]/g, "'")
               .replace(/[“”]/g, '"')
               .replace(/…/g, '...');
}

function isNaturalUiString(s) {
    if (!s || typeof s !== 'string') return false;
    const t = s.trim();
    if (t.length < 2 || t.length > 600) return false;
    const withoutLeadingPlaceholders = t.replace(/^(?:\{\d+\}\s*)+/, '');
    if (!/^[A-Z0-9\[]/.test(withoutLeadingPlaceholders)) return false;
    if (!/[a-zA-Z]{2,}/.test(t)) return false;
    if (/^M[\s\d.-]/.test(t)) return false;
    if (/^(https?:|file:|mailto:|data:|chrome:|antigravity:|vscode:|ws:|wss:|go\/|b\/)/i.test(t)) return false;
    if (/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(t)) return false;
    if (!t.includes(' ')) {
        if (!/^[A-Z][a-z]{2,20}[.…!?:]?$/.test(t)) return false;
    } else {
        const withoutPlaceholders = t.replace(/\{\d+\}/g, 'X');
        if (/[{}[\]<>$\\|=+;`~^]/.test(withoutPlaceholders) && !/^\[(Dev Mode|Beta|Experimental)\]/i.test(t)) return false;
        if (/\b(function|return|const|var|let|import|export|typeof|undefined|null|true|false|Promise|Error|Object|Array|String|Number)\b/.test(withoutPlaceholders)) return false;
        if (/\b(flex|items-center|justify-|bg-|text-|border-|px-|py-|mt-|mb-|w-|h-|rounded|hidden|block|inline|relative|absolute|shrink-0|truncate|select-none|cursor-pointer|outline-none)\b/.test(withoutPlaceholders)) return false;
        const words = withoutPlaceholders.split(/\s+/);
        if (words.some(w => w.length > 40)) return false;
    }
    return true;
}

function normalizeTemplateLiteral(raw) {
    let out = '';
    let idx = 0;
    let slot = 0;
    while (idx < raw.length) {
        if (raw[idx] === '\\' && idx + 1 < raw.length) {
            out += raw.slice(idx, idx + 2);
            idx += 2;
            continue;
        }
        if (raw[idx] === '$' && raw[idx + 1] === '{') {
            let depth = 1;
            let j = idx + 2;
            while (j < raw.length && depth > 0) {
                if (raw[j] === '\\') { j += 2; continue; }
                if (raw[j] === '"' || raw[j] === "'" || raw[j] === '`') {
                    const q = raw[j++];
                    while (j < raw.length && raw[j] !== q) {
                        if (raw[j] === '\\') j += 2;
                        else j++;
                    }
                } else if (raw[j] === '{') {
                    depth++;
                } else if (raw[j] === '}') {
                    depth--;
                }
                j++;
            }
            if (depth !== 0) return null;
            out += `{${slot++}}`;
            idx = j;
            continue;
        }
        out += raw[idx++];
    }
    return out;
}

function extractUiStringsFromBundle(js) {
    const extracted = new Map();
    const addCandidate = (raw, category) => {
        if (!raw) return;
        let s = raw
            .replace(/\\n/g, ' ')
            .replace(/\\"/g, '"')
            .replace(/\\'/g, "'")
            .replace(/\\u2026/g, '...')
            .replace(/\\u2014/g, '—')
            .replace(/\\u2013/g, '–')
            .trim();
        s = normalizeUiText(s);
        if (!isNaturalUiString(s)) return;
        if (!extracted.has(s)) extracted.set(s, new Set());
        extracted.get(s).add(category);
    };

    const propRegex = /(?:(?:"(aria-label|data-tooltip-content)")|\b(label|sublabel|title|placeholder|description|shortDescription|tooltip|tooltipText|tooltipContent|ariaLabel|emptyMessage|emptyText|errorMessage|helperText|confirmText|cancelText|buttonText|heading|subheading|subtitle|header|content|message|detail))\s*:\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g;
    let m;
    while ((m = propRegex.exec(js)) !== null) {
        const prop = m[1] || m[2];
        const val = m[3] !== undefined ? m[3] : m[4];
        addCandidate(val, `prop:${prop}`);
    }

    const condPropRegex = /(?:(?:"(aria-label|data-tooltip-content)")|\b(label|sublabel|title|placeholder|description|shortDescription|tooltip|tooltipText|tooltipContent|ariaLabel|heading|subheading|subtitle|header|content|message|detail))\s*:\s*[^,?{}]+?\?\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')\s*:\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g;
    while ((m = condPropRegex.exec(js)) !== null) {
        const prop = m[1] || m[2];
        addCandidate(m[3] ?? m[4], `condProp:${prop}`);
        addCandidate(m[5] ?? m[6], `condProp:${prop}`);
    }

    const ternaryRegex = /(?:return|\b[a-zA-Z0-9_$]+\s*=)\s*[^;{}()]+?\?\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')\s*:\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g;
    while ((m = ternaryRegex.exec(js)) !== null) {
        addCandidate(m[1] ?? m[2], 'ternary');
        addCandidate(m[3] ?? m[4], 'ternary');
    }

    const ceRegex = /createElement\(\s*(?:[A-Za-z0-9_$.]+|"[a-z0-9-]+")\s*,\s*(?:null|void 0|\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|[A-Za-z0-9_$.]+)\s*,([\s\S]{1,400}?)\)/g;
    while ((m = ceRegex.exec(js)) !== null) {
        const childrenChunk = m[1];
        const strMatches = childrenChunk.matchAll(/(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g);
        for (const sm of strMatches) {
            const idxInChunk = sm.index;
            const before = childrenChunk.slice(Math.max(0, idxInChunk - 25), idxInChunk);
            if (/(?:className|name|variant|size|id|key|type|role|href|target|rel|place|to|mode|style|stroke|fill|d|viewBox|data-[a-z-]+)\s*:\s*$/.test(before)) {
                continue;
            }
            addCandidate(sm[1] ?? sm[2], 'jsx:child');
        }
    }

    // 4. createElement 直接传递字符串子节点 (避免子节点包含括号如 "(invoked with /browser)" 时被 ceRegex 误截断)
    const directCeRegex = /createElement\(\s*(?:[A-Za-z0-9_$.]+|"[a-z0-9-]+")\s*,\s*(?:null|void 0|\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|[A-Za-z0-9_$.]+)\s*,\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g;
    while ((m = directCeRegex.exec(js)) !== null) {
        addCandidate(m[1] ?? m[2], 'jsx:child');
    }

    // 5. 条件属性单侧字符串匹配 (覆盖形如 description: cond ? "str" : createElement(...) 的非对称三元表达式)
    const condPropSingleRegex = /(?:(?:"(aria-label|data-tooltip-content)")|\b(label|sublabel|title|placeholder|description|shortDescription|tooltip|tooltipText|tooltipContent|ariaLabel|heading|subheading|subtitle|header|content|message|detail))\s*:\s*[^,?{}]+?\?\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g;
    while ((m = condPropSingleRegex.exec(js)) !== null) {
        const prop = m[1] || m[2];
        addCandidate(m[3] ?? m[4], `condProp:${prop}`);
    }

    // 6. 反引号模板字面量（属性与 createElement 直接子节点）
    const templatePropRegex = /(?:(?:"(aria-label|data-tooltip-content)")|\b(label|sublabel|title|placeholder|description|shortDescription|tooltip|tooltipText|tooltipContent|ariaLabel|emptyMessage|emptyText|errorMessage|helperText|confirmText|cancelText|buttonText|heading|subheading|subtitle|header|content|message|detail))\s*:\s*`((?:[^`\\]|\\.)*)`/g;
    while ((m = templatePropRegex.exec(js)) !== null) {
        const tpl = normalizeTemplateLiteral(m[3]);
        if (tpl && tpl.length <= 600 && !tpl.trimStart().startsWith('<')) {
            addCandidate(tpl, `tplProp:${m[1] || m[2]}`);
        }
    }

    const templateCeRegex = /createElement\(\s*(?:[A-Za-z0-9_$.]+|"[a-z0-9-]+")\s*,\s*(?:null|void 0|\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|[A-Za-z0-9_$.]+)\s*,\s*`((?:[^`\\]|\\.)*)`/g;
    while ((m = templateCeRegex.exec(js)) !== null) {
        const tpl = normalizeTemplateLiteral(m[1]);
        if (tpl && tpl.length <= 600 && !tpl.trimStart().startsWith('<')) {
            addCandidate(tpl, 'tpl:jsx');
        }
    }

    return extracted;
}

function extractUiStringsFromI18nCatalog(catalog, extracted = new Map()) {
    if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) {
        return extracted;
    }
    for (const entry of Object.values(catalog)) {
        const raw = entry && typeof entry.message === 'string' ? entry.message : '';
        if (!raw) continue;
        // 跳過 ICU 複數／選擇語法模板，避免將原始碼條件運算式寫入詞條基準
        if (/^\{\s*[A-Z0-9_]+\s*,\s*(?:plural|select|selectordinal)\s*,/i.test(raw)) continue;

        let hasPlaceholder = false;
        let s = raw.replace(/\$(?:START|END)_[A-Z0-9_]+\$/g, () => {
            hasPlaceholder = true;
            return '';
        });
        let slot = 0;
        const seenVars = new Map();
        s = s.replace(/\$([A-Z0-9_]+)\$/g, (_m, name) => {
            hasPlaceholder = true;
            if (!seenVars.has(name)) seenVars.set(name, slot++);
            return `{${seenVars.get(name)}}`;
        });

        s = normalizeUiText(s);
        if (!isNaturalUiString(s)) continue;
        if (!extracted.has(s)) extracted.set(s, new Set());
        extracted.get(s).add(hasPlaceholder ? 'i18n:tpl' : 'i18n:plain');
    }
    return extracted;
}

function parseScanUiOptions(args) {
    const options = { updateBaseline: false, bundle: null, version: null };
    const seen = new Set();
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (!['--update-baseline', '--bundle', '--version'].includes(arg) || seen.has(arg)) {
            throw new Error(`不支援或重複的 scan-ui 參數：${arg}`);
        }
        seen.add(arg);
        if (arg === '--update-baseline') {
            options.updateBaseline = true;
        } else {
            const value = args[++i];
            if (!value || value.startsWith('--')) throw new Error(`${arg} 必須指定值`);
            options[arg === '--bundle' ? 'bundle' : 'version'] = value;
        }
    }
    if (Boolean(options.bundle) !== Boolean(options.version)) {
        throw new Error('本機掃描必須同時指定 --bundle 與 --version；版本須先從來源應用程式核對');
    }
    if (options.version && !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(options.version)) {
        throw new Error('--version 必須是已核對的完整版本，例如 2.36.0');
    }
    return options;
}

async function cmdScanUi(args = []) {
    const options = parseScanUiOptions(args);
    const { updateBaseline } = options;
    let info = null;
    let httpsPort = null;
    let appVersion = options.version || 'unknown';
    let js;
    let bundleSource;
    let baseUrl = null;
    if (options.bundle) {
        if (!fs.statSync(options.bundle).isFile()) throw new Error('--bundle 必須指向本機 JavaScript 檔案');
        const raw = fs.readFileSync(options.bundle);
        js = raw.toString('utf8');
        bundleSource = { kind: 'local-static-bundle', capturedAt: new Date().toISOString(), bytes: raw.length, sha256: crypto.createHash('sha256').update(raw).digest('hex') };
        console.log(`[*] 正在掃描 v${appVersion} 本機靜態介面套件（${raw.length} 位元組）；本次不連線或呼叫 RPC。`);
    } else {
        const active = await requireActiveServer();
        if (!active) return;
        ({ info, httpsPort } = active);
        baseUrl = active.origin || `https://127.0.0.1:${httpsPort}`;
        try {
            const indexHtml = await fetchUrl(`${baseUrl}/`);
            const verMatch = indexHtml.match(/"appVersion"\s*:\s*"([^"]+)"/);
            if (verMatch) appVersion = verMatch[1];
        } catch (e) {
            console.warn(`[提醒] 無法取得用戶端版本：${e.message}`);
        }
        console.log(`[*] 正在從用戶端 v${appVersion} 的 ${baseUrl}/main.js 擷取靜態介面與工具提示字串...`);
        js = await fetchUrl(`${baseUrl}/main.js`);
    }
    const extracted = extractUiStringsFromBundle(js);
    if (!options.bundle && baseUrl) {
        try {
            const i18nRaw = await fetchUrl(`${baseUrl}/i18n/en.json`, 8000);
            if (i18nRaw && i18nRaw.trimStart().startsWith('{')) {
                const i18nCatalog = JSON.parse(i18nRaw);
                const before = extracted.size;
                extractUiStringsFromI18nCatalog(i18nCatalog, extracted);
                console.log(`[√] 偵測到官方 i18n 詞庫（/i18n/en.json：${Object.keys(i18nCatalog).length} 條），合併去重後新增擷取 ${extracted.size - before} 條。`);
            }
        } catch (e) {
            console.log(`[i] 未取得 /i18n/en.json（舊版用戶端可忽略）：${e.message}`);
        }
    }
    if (extracted.size === 0) throw new Error('未擷取到介面字串，已中止掃描以保留既有基準');

    // 本機模式只讀取靜態資料，不探測伺服器或使用登入權杖。
    if (options.bundle) {
        // 此基準不包含伺服器動態提供的介面文字。
    } else if (!info.csrfToken) {
        console.warn('[提醒] 未找到 --csrf_token（v2.34.0 起改由標準輸入傳遞權杖）。本次僅掃描靜態套件，不會擷取 GetUserStatus、RetrieveUserQuotaSummary、Mendel 與 SlashCommands 的動態介面文字。');
    } else {
        try {
            const mendelData = await postJsonRpc(
                `https://127.0.0.1:${httpsPort}/exa.language_server_pb.LanguageServerService/GetMendelFlags`,
                info.csrfToken,
                {}
            );
            const exps = (mendelData && mendelData.experimentConfig && mendelData.experimentConfig.experiments) || (mendelData && mendelData.flags) || [];
            const walkJson = (obj, keyName) => {
                if (!obj || typeof obj !== 'object') return;
                if (Array.isArray(obj)) {
                    for (const item of obj) walkJson(item, keyName);
                    return;
                }
                for (const [k, v] of Object.entries(obj)) {
                    if (typeof v === 'string' && /^(title|description|label|sublabel|tooltip|placeholder|message|heading|subtitle)$/i.test(k)) {
                        const s = normalizeUiText(v);
                        if (isNaturalUiString(s)) {
                            if (!extracted.has(s)) extracted.set(s, new Set());
                            extracted.get(s).add(`mendel:${keyName}`);
                        }
                    } else if (v && typeof v === 'object') {
                        walkJson(v, keyName);
                    }
                }
            };
            for (const exp of exps) {
                const keyName = exp.keyString || exp.name || 'flag';
                if (/cli-announcement/i.test(keyName)) continue;
                const valStr = typeof exp.string === 'string' ? exp.string : (typeof exp.value === 'string' ? exp.value : '');
                if (!valStr) continue;
                const trimmed = valStr.trim();
                if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
                    try {
                        walkJson(JSON.parse(trimmed), keyName);
                    } catch (jsonErr) {
                        console.warn(`[提醒] 無法解析 Mendel 實驗 ${keyName} 的 JSON：${jsonErr.message}`);
                    }
                } else if (trimmed.includes(' ')) {
                    const s = normalizeUiText(trimmed);
                    if (isNaturalUiString(s)) {
                        if (!extracted.has(s)) extracted.set(s, new Set());
                        extracted.get(s).add(`mendel:${keyName}`);
                    }
                }
            }
        } catch (e) {
            console.warn(`[提醒] 無法取得 Mendel 實驗設定：${e.message}`);
        }

        // 透過 RPC 擷取伺服器提供的動態介面文字與內建 Slash 指令說明。
        let us = null;
        const recordRpcString = (rawText, source) => {
            const s = normalizeUiText(rawText || '');
            if (isNaturalUiString(s)) {
                if (!extracted.has(s)) extracted.set(s, new Set());
                extracted.get(s).add(source);
            }
        };
        try {
            us = await postJsonRpc(`https://127.0.0.1:${httpsPort}/exa.language_server_pb.LanguageServerService/GetUserStatus`, info.csrfToken, {});
            for (const cfg of (us?.userStatus?.cascadeModelConfigData?.clientModelConfigs || [])) {
                recordRpcString(cfg?.tagDescription, 'rpc:userStatus');
            }
            recordRpcString(us?.userStatus?.userTier?.upgradeSubscriptionText, 'rpc:userStatus');
        } catch (e) {
            console.warn(`[提醒] 無法取得使用者狀態的動態介面文字：${e.message}`);
        }

        try {
            const quota = await postJsonRpc(`https://127.0.0.1:${httpsPort}/exa.language_server_pb.LanguageServerService/RetrieveUserQuotaSummary`, info.csrfToken, {});
            for (const grp of (quota?.response?.groups || quota?.groups || [])) {
                recordRpcString(grp?.description, 'rpc:quotaSummary');
                for (const bkt of (grp?.buckets || [])) {
                    recordRpcString(bkt?.displayName, 'rpc:quotaSummary');
                    recordRpcString(bkt?.description, 'rpc:quotaSummary');
                }
            }
        } catch (e) {
            console.warn(`[提醒] 無法取得配額摘要的動態介面文字：${e.message}`);
        }

        try {
            const defaultModel = us?.userStatus?.cascadeModelConfigData?.defaultOverrideModelConfig?.modelOrAlias;
            const scData = await postJsonRpc(`https://127.0.0.1:${httpsPort}/exa.language_server_pb.LanguageServerService/GetSlashCommands`, info.csrfToken, {
                cascadeConfig: {
                    plannerConfig: {
                        planModel: defaultModel?.model || 'MODEL_PLACEHOLDER_M26',
                        requestedModel: defaultModel || { model: 'MODEL_PLACEHOLDER_M26' }
                    }
                }
            });
            for (const cmd of (scData?.commands || [])) {
                const defPath = cmd.info?.definitionPath || '';
                if (defPath && !/[\\/]\.gemini[\\/]antigravity[\\/]builtin[\\/]/i.test(defPath)) continue;
                recordRpcString(cmd.description, 'rpc:slashCommand');
            }
        } catch (e) {
            console.warn(`[提醒] 無法取得內建 Slash 指令說明：${e.message}`);
        }
    }

    const allStrings = [...extracted.keys()].sort();
    console.log(`[完成] 本次掃描擷取了 ${allStrings.length} 個介面與工具提示字串。`);

    // 載入目前的字典鍵，供本次掃描比對。
    const dictsDir = path.join(__dirname, '..', 'dicts');
    const dictResult = loadDictNormalizedKeys(dictsDir, { lowercase: true });
    if (dictResult.hasError) {
        process.exitCode = 1;
    }
    const dictSet = dictResult.keySet;
    const dictLowerSet = dictResult.lowerSet;

    // 與版本控制中的介面字串基準比對。
    const baselinePath = path.join(__dirname, 'ui_strings_baseline.json');
    let addedStrings = allStrings;
    let baselineReadFailed = false;
    if (fs.existsSync(baselinePath)) {
        try {
            const baselineData = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
            if (!baselineData || typeof baselineData !== 'object') {
                throw new Error('ui_strings_baseline.json 解析結果為空或不是物件');
            }
            const baseList = Array.isArray(baselineData) ? baselineData : (Array.isArray(baselineData.strings) ? baselineData.strings : null);
            if (!baseList) {
                throw new Error('ui_strings_baseline.json 缺少 strings 陣列');
            }
            const baseSet = new Set(baseList);
            const curSet = new Set(allStrings);

            addedStrings = allStrings.filter(s => !baseSet.has(s));
            const removedStrings = baseList.filter(s => !curSet.has(s));

            console.log('\n------------------ 介面字串版本差異 ------------------');
            console.log(`基準版本：v${baselineData.version || '未知'}（${baseList.length} 個）｜本次掃描：v${appVersion}（${allStrings.length} 個）`);
            if (addedStrings.length === 0 && removedStrings.length === 0) {
                console.log('[完成] 本次掃描與基準的字串相同，未發現新增或移除的項目。');
            } else {
                console.log(`[差異] 新增 ${addedStrings.length} 個介面或工具提示字串，移除 ${removedStrings.length} 個舊字串。`);
            }
        } catch (e) {
            baselineReadFailed = true;
            console.warn('[提醒] 無法讀取介面字串基準：', e.message);
            process.exitCode = 1;
        }
    } else {
        console.log('\n[提醒] 尚未建立介面字串基準 scripts/ui_strings_baseline.json。');
    }

    // 這裡僅比對靜態字典鍵；模板、拆段文字與受保護內容仍須檢查執行期規則。
    const untranslatedNew = addedStrings
        .filter(s => !dictSet.has(s) && !dictLowerSet.has(s.toLowerCase()))
        .map(s => ({ str: s, cats: [...(extracted.get(s) || [])].join(',') }));

    console.log('\n------------------ 新增字串與靜態字典比對 ------------------');
    if (untranslatedNew.length === 0) {
        console.log('[√] 新增字串均可找到對應的靜態字典鍵；實際顯示仍取決於執行期情境與保護規則。');
    } else {
        console.log(`[!] 有 ${untranslatedNew.length} 個新增字串尚無靜態字典鍵；其中可能包含動態模板與拆段文字，請一併核對執行期規則：`);
        for (const item of untranslatedNew.slice(0, 40)) {
            console.log(`    * [${item.cats}] ${item.str}`);
        }
        if (untranslatedNew.length > 40) {
            console.log(`    另有 ${untranslatedNew.length - 40} 個字串。完整清單已儲存至 scratch/untranslated_ui_diff.json。`);
        }
        const scratchDir = path.join(__dirname, '..', 'scratch');
        fs.mkdirSync(scratchDir, { recursive: true });
        const diffOutPath = path.join(scratchDir, 'untranslated_ui_diff.json');
        fs.writeFileSync(diffOutPath, JSON.stringify(untranslatedNew, null, 2), 'utf8');
        console.log(`[完成] 待檢查的新增字串清單已儲存至：${diffOutPath}`);
    }

    if (updateBaseline) {
        if (baselineReadFailed || dictResult.hasError || !/^\d+\.\d+\.\d+$/.test(appVersion)) {
            throw new Error('基準、字典或來源版本無法確認，已中止 --update-baseline 以保留既有資料');
        }
        const payload = {
            version: appVersion,
            updatedAt: new Date().toISOString().slice(0, 10),
            count: allStrings.length,
            ...(bundleSource ? { source: bundleSource } : {}),
            strings: allStrings
        };
        fs.writeFileSync(baselinePath, JSON.stringify(payload, null, 2), 'utf8');
        console.log(`\n[√] 已將本次 v${appVersion} 掃描的 ${allStrings.length} 個介面字串寫入基準：${baselinePath}`);
    } else {
        console.log('\n確認字典與執行期規則後，可加入 --update-baseline，將本次掃描儲存為後續比對的基準。');
    }
}

async function main() {
    const [,, command, ...args] = process.argv;
    switch (command) {
        case 'port':
            await cmdPort();
            break;
        case 'search':
            await cmdSearch(args[0], args[1]);
            break;
        case 'slice':
            await cmdSlice(args[0], args[1]);
            break;
        case 'scan-marketplace':
            await cmdScanMarketplace(args);
            break;
        case 'scan-ui':
            await cmdScanUi(args);
            break;
        default:
            console.log('Antigravity 介面分析與診斷工具（dev_tool.js）');
            console.log('可使用以下指令：');
            console.log('  node scripts/dev_tool.js port                                  - 檢查語言伺服器 PID、連接埠與 CSRF 權杖');
            console.log('  node scripts/dev_tool.js search <keyword>                      - 在執行中的介面 main.js 搜尋關鍵字');
            console.log('  node scripts/dev_tool.js slice <pos> [len]                     - 檢視 main.js 中指定位置的程式碼片段');
            console.log('  node scripts/dev_tool.js scan-marketplace [--update-baseline]  - 掃描本機外掛程式/MCP 市集快取，並與基準及字典比對');
            console.log('  node scripts/dev_tool.js scan-ui [--update-baseline]           - 掃描執行中的介面套件，並與基準及字典比對');
            console.log('  node scripts/dev_tool.js scan-ui --bundle main.js --version 2.38.0 [--update-baseline] - 唯讀掃描本機靜態套件；版本須先從來源應用程式核對');
            break;
    }
}

if (require.main === module) {
    main().catch(err => {
        console.error('[错误]', err.message);
        process.exitCode = 1;
    });
}

module.exports = {
    normalizeUiText,
    isNaturalUiString,
    extractUiStringsFromBundle,
    extractUiStringsFromI18nCatalog,
    parseScanUiOptions,
    getMarketplaceCacheRoot
};
