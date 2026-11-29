'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { patchMenuJs } = require('../src/main_patches');

test('native menu translation keeps prototype names and unknown labels while handling mnemonics and ellipses', () => {
    for (const useTw of [true, false]) {
        const menu = { items: [
            { label: '&Settings' }, { label: 'Open Folder…' }, { label: 'Move & Resize' },
            { label: 'constructor' }, { label: '__proto__' }, { label: 'toString' },
            { label: 'open settings' }, { label: 'R&D' },
            { label: 'File', submenu: { items: [{ label: 'Save As…' }] } }
        ] };
        let applied;
        const electron_1 = { Menu: { setApplicationMenu(m) { applied = m; } } };
        const code = patchMenuJs('electron_1.Menu.setApplicationMenu(menu);', useTw);
        vm.runInNewContext(code, { menu, electron_1 });
        assert.equal(applied, menu);
        assert.equal(menu.items[0].label, useTw ? '設定(&S)' : '设置(&S)');
        assert.equal(menu.items[1].label, useTw ? '開啟資料夾...' : '打开文件夹...');
        assert.equal(menu.items[2].label, useTw ? '移動並調整大小' : '移动并调整大小');
        assert.deepEqual(menu.items.slice(3, 8).map(item => item.label), ['constructor', '__proto__', 'toString', 'open settings', 'R&D']);
        assert.equal(menu.items[8].submenu.items[0].label, useTw ? '另存新檔...' : '另存为...');
        const labels = menu.items.map(item => item.label);
        electron_1.Menu.setApplicationMenu(menu);
        assert.deepEqual(menu.items.map(item => item.label), labels, 're-applying the menu hook must not append a second mnemonic');
        assert.equal(menu.items.find(item => item.label === '&Settings'), menu.items[0], 'upstream menu lookups can still find the original label');
    }
});
