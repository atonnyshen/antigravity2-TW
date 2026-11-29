'use strict';
const fs = require('fs');
const crypto = require('crypto');

// ElectronAsarIntegrity 記錄 app.asar 標頭的 SHA-256。回傳更新後的 Info.plist 內容，不需要更新時原樣回傳；
// readAsar 只在 Info.plist 含有這個項目時才讀取
function withAsarIntegrity(plistContent, readAsar) {
    if (!plistContent.includes('ElectronAsarIntegrity')) return plistContent;
    const integrityRegex = /(<key>ElectronAsarIntegrity<\/key>\s*<dict>\s*<key>Resources\/app\.asar<\/key>\s*<dict>(?:(?!<\/?dict\b)[\s\S])*?<key>hash<\/key>\s*<string>)[a-fA-F0-9]{64}(<\/string>)/;
    if (!integrityRegex.test(plistContent)) {
        throw new Error('無法辨識 ElectronAsarIntegrity 格式，保留原檔。');
    }
    const entry = plistContent.match(/<key>ElectronAsarIntegrity<\/key>\s*<dict>\s*<key>Resources\/app\.asar<\/key>\s*<dict>((?:(?!<\/?dict\b)[\s\S])*)<\/dict>/);
    const algorithms = entry && Array.from(entry[1].matchAll(/<key>algorithm<\/key>\s*<string>([^<]+)<\/string>/g));
    if (!algorithms || algorithms.length !== 1 || algorithms[0][1] !== 'SHA256') {
        throw new Error('不支援此 ElectronAsarIntegrity 演算法，保留原檔。');
    }
    const asarBuf = readAsar();
    if (!Buffer.isBuffer(asarBuf) || asarBuf.length < 16 || asarBuf.readUInt32LE(0) !== 4) {
        throw new Error('ASAR 標頭格式不正確，無法更新 ElectronAsarIntegrity。');
    }
    const headerSize = asarBuf.readUInt32LE(4);
    const innerSize = asarBuf.readUInt32LE(8);
    const headerStrSize = asarBuf.readUInt32LE(12);
    if (headerSize < 8 || innerSize !== headerSize - 4 || !headerStrSize ||
        headerStrSize > innerSize - 4 || 8 + headerSize > asarBuf.length) {
        throw new Error('ASAR 標頭長度不正確，無法更新 ElectronAsarIntegrity。');
    }
    const headerHash = crypto.createHash('sha256').update(asarBuf.subarray(16, 16 + headerStrSize)).digest('hex');
    return plistContent.replace(integrityRegex, (_, prefix, suffix) => prefix + headerHash + suffix);
}

// 以不跟隨連結的方式讀取目前工作目錄裡的一般檔案；O_NONBLOCK 讓 FIFO 等特殊檔案不會卡住開啟
function readRegularNoFollow(name) {
    const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0) | (fs.constants.O_NONBLOCK || 0);
    const fd = fs.openSync(name, flags);
    try {
        const st = fs.fstatSync(fd);
        if (!st.isFile()) throw new Error('拒絕讀取非一般檔案：' + name);
        return { content: fs.readFileSync(fd), st };
    } finally {
        fs.closeSync(fd);
    }
}

// 先寫入同一目錄裡唯一名稱的暫存檔（wx：已有同名項目就失敗，不跟隨連結），再改名取代。
// root 寫入使用者的執行目錄時，目標若被換成連結，改名只會取代連結本身，不會寫進連結指向的檔案
// owner 只能用在已核對身分的目錄（以相對名稱寫入）：上層目錄可被使用者替換時，交出擁有者會讓使用者擁有落在系統目錄裡的檔案。
// mode 指定時精確設定權限（不受 umask 影響）；sync 在改名前寫入磁碟（置換 App 檔案時使用）
function writeFileReplacing(file, content, owner = null, { mode, sync = false } = {}) {
    const temp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    const data = Buffer.isBuffer(content) ? content : Buffer.from(content);
    try {
        const fd = fs.openSync(temp, 'wx', mode === undefined ? 0o644 : mode);
        try {
            for (let offset = 0; offset < data.length;) offset += fs.writeSync(fd, data, offset, data.length - offset);
            if (owner) fs.fchownSync(fd, owner.uid, owner.gid);
            if (mode !== undefined) fs.fchmodSync(fd, mode);
            if (sync) fs.fsyncSync(fd);
        } finally {
            fs.closeSync(fd);
        }
        fs.renameSync(temp, file);
    } catch (error) {
        try { fs.unlinkSync(temp); } catch {}
        throw error;
    }
}

module.exports = { withAsarIntegrity, readRegularNoFollow, writeFileReplacing };
