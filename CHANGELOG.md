# 更新紀錄

## 3.11.0 — 2026-12-20

### Antigravity v2.42.0 適配與上游 `v2.41.3_002` 合併

- **v2.42.0 介面與官方 i18n 詞庫擴充**：對齊本機實裝的 Antigravity `v2.42.0` 桌面端資源（`language_server` 改以明文 HTTP 提供 `/main.js` 與官方 `/i18n/en.json`，共 `7,311` 筆原始鍵、`5,576` 條獨立訊息），並同步上游 `qqxpee/antigravity2-cn`（至 `v2.41.3_002`、`4cd9ce4`）。新增 `dicts/page_v242.json` 與 `dicts_tw/page_v242.json`（淨收錄 **`1,004`** 條：含上游 `v2.39.0`–`v2.41.3` 缺漏詞條與 `v2.42.0` 新增多詞 UI 文案，涵蓋遠端控制配對碼、顯示語言設定、瀏覽器／電腦操作、語音聽寫錯誤訊息與外掛套裝更新等），繁體中文全數通過 `compare_dicts.js --rules-dir rules` 與台灣 IT 術語檢查。
- **語義修正與市集全量覆蓋**：併入上游 PR #77，將上下文視窗剩餘空間標籤 `Free` 由「免費」改為「可用」（簡繁同步），並將 `dicts_tw/common.json` 殘留的 2 處「勾點」改為 `Hook`。重新掃描本機外掛程式與 MCP 市集（`161` 項，較基準 `118` 項新增 `44` 項、變更 `3` 項、移除 `1` 項），將 `47` 項未翻譯描述全數補齊至 `dicts/page_mcp_knowledge.json` 與 `dicts_tw/page_mcp_knowledge.json`（涵蓋上游 `34` 項與 `13` 項全新項目：`cad`、`earth-science`、`google-health-developer`、`human-robot-interaction`、`robotics-hardware-design`、`robotics-overview`、`robotics-planning-and-control`、`robotics-simulation`、`alize`、`framer`、`lawstronaut`、`mint`、`mozark`），並更新 `scripts/marketplace_catalog_baseline.json` 至 `161` 項。
- **宣告式動態規則、分段 JSX 與作用域隔離**：於 `rules/runtime_rules.json` 擴充至 `353` 條動態規則（納入上游 `v2.39.0`–`v2.41.3` 規則與 `v2.42.0` ICU 複數模板規則，並清理 3 條與既有規則重複的失效規則）；於 `src/rules_schema.js` 與 `src/preload_runtime.js` 新增含遞迴深度保護的 `exactOrDynamic` 轉換，讓 `banked-reset-expires-days-with-prefix` 同步翻譯前置字串。於 `translateContextualText` 以 `valNorm` 優先比對順序移入上游 `v2.39.0`–`v2.40.0` 分段 JSX 與上下文限定規則（AI 點數提示、`Authentication`、`Dictation`、`Confirmation`、`Relaunch`、`Snoozed`、`Tomorrow`、`Unverified`、`Granted`、`Mentioned`、`Collapse`、`Member`、`Private`/`Shared`、`project-invite-row-*`、`rewind-request-step`）。
- **診斷工具升級與回歸測試**：`scripts/dev_tool.js` 新增明文 HTTP 連線備援（`findWebPort`／`fetchUrl`／`postJsonRpc`），並併入上游 `extractUiStringsFromI18nCatalog` 以合併掃描 `/i18n/en.json`。確認 `v2.42.0` 已移除 `dist/computer/hud*.js`，引擎會自動跳過缺檔。新增 `test/ui242.test.js` 涵蓋繁簡雙語、動態複數規則、分段上下文、嚴格隔離反例與 `extractUiStringsFromI18nCatalog` 單元測試，並提升純翻譯包最低相容引擎版本至 `3.11.0`。

### 升級方式

**請下載本版 GitHub 發布頁的 Source code (zip)，完整解壓縮後重新執行安裝器並同步背景守護。** 本版包含 `src/preload_runtime.js`、`src/rules_schema.js` 與 `scripts/dev_tool.js` 更新，純翻譯資料包無法單獨升級引擎程式碼。完成後請完整結束（`Cmd+Q`）並重新啟動 Antigravity 以載入新版套件。

## 3.10.1 — 2026-12-06

### v2.38.0 分段 JSX、API 金鑰超連結與動態佔位符補強

- **API 金鑰與儲備重設分段修復**：於 `src/preload_runtime.js` 新增 `[data-testid="api-keys-section"]` 與 `aistudio.google.com/apikey` 上下文規則，完整翻譯分割在超連結元件兩側的 `Add [your Google AI Studio key] to use Gemini models at API pricing for chats on this computer.`（同時修正 `[data-testid="api-keys-status-badge"]` 的 `Active` 顯示為「已啟用」）；於 `rules/runtime_rules.json` 新增 `^Saved Gemini API key ending in (.+)$`，修正後半句殘留 `ending in ...` 的問題，並在 `dicts/` 與 `dicts_tw/` 補齊 `Enter API key`、`API key saved.`／`reset.`／`deleted.` 與 `Failed to save API key. Please try again.`。另補齊 `banked-resets-count` 分離節點 `2 available`、儲備重設資格提示、到期倒數（`· Expires ... (Nd left)`）與兌換通知動態規則。
- **系統設定權限指引與全 UI 分段 JSX 掃描補全**：依據實機 `v2.38.0` `main.js` 全面掃描 React 分段子節點，補齊電腦操控「系統設定」權限操作四種分支引導與 `needs ... to use your computer.`、外部連結確認（`Always open ... links without asking`）、按鍵提示（`Hold <kbd>...</kbd> to upload / to add to Agent`）、遠端控制啟用提示、iframe 內嵌受限提示、刪除 MCP／技能彈窗、還原快照指引、AI Studio 專案匯入、帳戶切換提示、Git 提交檔案變更、SSH 設定無主機提示、MCP 瀏覽器登入提示與 `Start Best-of-N` 等分段文案，並在 `attrDynamicRules` 新增 `e.g., ...` 佔位符規則（如 `e.g., example.com`）。
- **測試與打包驗證**：於 `test/ui238.test.js` 新增繁簡雙語 `v3.10.1` 分段 JSX、佔位符與嚴格隔離測試，並同步提升純翻譯包最低相容引擎版本至 `3.10.1`。

## 3.10.0 — 2026-12-06

### Antigravity v2.38.0 全介面適配與原生電腦操控補丁

- **v2.38.0 靜態基準與市集全量覆蓋**：以本機實裝的 Antigravity `v2.38.0` 桌面端資源重新建立介面基準（共 `3,080` 條，較 `v2.37.0` 新增 `202` 條、移除 `32` 條；保存來源檔案大小與 `SHA-256`）。新增 `dicts/page_v238.json` 與 `dicts_tw/page_v238.json`（涵蓋 API Key 設定、儲備配額重設 Banked Resets、Chrome Cookie 匯入、電腦操控應用程式權限、語音通話評分、季節裝飾切換、工作區信任及外掛面板異常狀態），並依 Live `main.js` 補齊 `Allow or block sites...`、`Couldn't save this change. Try again.`、`Never used` 與 `Resetting...` 等遺漏詞條；同步升級 `scripts/dev_tool.js` 為 `scan-marketplace`（取代舊 RPC `dump-mcp`）並建立 `scripts/marketplace_catalog_baseline.json`，將 `dicts_tw/page_mcp_knowledge.json` 的 118 項市集外掛程式與 MCP 描述全數校訂為台灣繁體中文。
- **宣告式動態規則與元件作用域防誤譯**：於 `rules/runtime_rules.json` 新增 `v2.38.0` 動態模板（含儲備配額剩餘次數、刪除服務資料、Chrome Cookie 匯入結果、`Last used {0}`、`{0}. Click to retry.` 等），並將 `Trust {0}`／`Untrust {0}`／`Keyboard input for {0}`／`Live tab of {0}`／`Relaunch {0} for {1}` 嚴格限定於 `attrDynamicRules`，避免誤譯一般英文段落；於 `src/preload_runtime.js` 補齊 `replace-skill-modal`、`url-security-chrome-import-button`、`banked-reset-*`、`computer-confirmation-crop`（含確認欄位標籤與 `Action` 動作動詞、`not available` 與縮圖 `alt`）、接管與待授權引導句（`Open ... to approve or take over.`），以及 `Accurate`、`Always`、`Hidden`、`Import`、`Location`、`Queued`、`Trust`/`Untrust` 的元件作用域限定與反例測試。
- **原生 Electron 選單列與系統通知補丁**：於 `src/main_patches.js` 與 `localization_engine.js` 新增 `dist/computer/computerTray.js` 與 `dist/computer/desktopTrayController.js` 補丁，將系統通知（「有代理需要您確認／您的權限」）與選單列電腦操控狀態（「需要確認」「需要權限」「已由您接管」「工作中」「在 Hub 中檢閱」「拒絕並停止」「停止所有代理」）完整在地化，並針對真實 `v2.38.0` `app.asar.bak` 驗證既有與新增全部注入點。

### 上游穩定性合併與跨平台回歸驗證

- **Windows 重新啟動工作目錄修復（整合上游 `e10e50d`）**：`localization_engine.js` 在 Windows 自動重啟 `Antigravity.exe` 時顯式設定 `cwd: installDir`，避免用戶端繼承安裝器資料夾鎖定導致無法移除暫存包；同步於 `test/installer_regressions.test.js` 新增回歸測試並通過 `node --test test/ui238.test.js` 等全量測試套件。

### 升級方式

**請下載本版 GitHub 發布頁的 Source code (zip)，完整解壓縮後重新執行安裝器並同步背景守護。** 本版包含 `localization_engine.js`、`src/main_patches.js` 與執行期規則引擎更新，純翻譯資料包無法單獨升級引擎程式碼。完成後請完整結束並重新啟動 Antigravity 以載入新版套件。

## 3.9.0 — 2026-12-02

### Antigravity v2.37.0 介面適配與作用域隔離最佳化

- **v2.37.0 靜態掃描基準與詞庫擴充**：以實際 Antigravity `v2.37.0` 桌面端頁面資源重建介面字串基準（共 `2,910` 條，較 `v2.36.0` 新增 `25` 條、移除 `9` 條；記錄來源 `bytes` 與 `SHA-256`）。新增 `dicts/page_v237.json` 與 `dicts_tw/page_v237.json` 涵蓋討論串連結操作（`Copy thread link`、`Copied thread link`、`Thread link copied`）、反應與引用介面（`Remove your reaction`、`React with {0}`、`and N others`、`N people`、`Quoted message`）、遠端自動化對話設定入口（`Set up in chat`、`Edit in chat`、`Set up remote automation in chat`、`Describe what should run and when...`）、主題與設定即時套用（`Add & apply`、`Enable & apply`、`Applying...`、`Enabling...`）、登入異常提示（`Sign-in is currently unavailable.`、`Retry loading sign-in for {0}`）及連結標題錯誤系列模板；預先填入聊天輸入框的自動化提示詞保留原文不翻。
- **規則優先序修正與作用域防誤譯**：修正 `attr-add`／`attr-enable` 與 `^Set up\s+(.+)$` 先行攔截導致 `Add & apply Dark Mode` 誤譯為「新增 & apply Dark Mode」及 `Set up in chat` 誤譯為「設定 in chat」的問題，確保多詞組模板優先命中。同步上游 `34d02a4` 的 80 餘條靜態詞條（含 ADC／環境憑證登出說明、網路機密／環境變數表單驗證、討論串搜尋狀態等）並以台灣軟體體例校訂；將 `Alert`、`Bug`、`Canceling`、`Deliverable`、`Diff`、`Document`、`Feeds`、`Idea`、`Inspect`、`Key`、`Link`、`Package`、`Respond`、`Rocket`、`Value`、`Worker`、`Message`（引用區後備標題）與 `People`（`@提及` 人員分區）改以面板／元件作用域精準比對，避免外掛名稱或一般程式碼識別字遭誤譯；`COORDINATOR_ICON_LABELS` 與 `COORDINATOR_COLOR_LABELS` 同步補齊。
- **主行程補丁核驗**：針對官方 `v2.37.0` 原始 `app.asar` 逐一驗證 `src/main_patches.js` 各注入點（選單、系統匣、更新彈窗、主行程對話框、IPC 資料夾、SSH 遠端連線流程與 WSL 等），全數命中且未見漏譯。

### 執行期效能與快取架構升級（整合上游 `b68d33b`）

- **有界讀取取代整樹掃描**：於 `src/preload_runtime.js` 引入 `readBoundedTextRaw`／`readBoundedText`／`getParentText`（配合 `dfsParentTexts` 與 `originalParentTexts` 快取）及 `SHORT_TEXT_SKIP_TAGS`，在走訪大容器或複雜 SVG 按鈕時依節點與字元上限提早結束，消除 `innerText` 重排與整樹 `.textContent` 二次方拼接。
- **下行祖先省略與屬性差異追蹤**：`SKIP_TAGS` 改用 `Set` O(1) 查詢；`translateNode` 下行引入 `isElementSelfIsolated` 與 `translateIsolatedToolChrome(node, ancestorChecked)`，在祖先已確認非隔離區時免除重複 `closest()` 沿鏈查詢；`translateExactOrDynamic` 新增非拉丁字元短路檢查（`HAS_LATIN_RE`）及 8,000 筆上限之 LRU `EXACT_DYNAMIC_CACHE`；`MutationObserver` 新增 `hasAncestorInSet` 祖孫剪枝與 `translatedAttrValues` 屬性差異比對，避免未變動屬性或已翻譯節點反覆觸發重掃。
- **效能與邊界回歸測試**：新增 `test/ui237_and_perf.test.js`，涵蓋 356 步超長對話（12,000+ 節點）零 `innerText`／零整樹 `textContent` 與二次走訪 `closest() <= 10` 斷言、`readBoundedTextRaw` 200 層空殼早退、8,000 筆快取淘汰、v2.37.0 規則優先序及面板作用域正反向隔離測試。

### 升級方式

**請下載本版 GitHub 發布頁的 Source code (zip)，完整解壓縮後重新執行安裝器並同步背景守護。** 本版包含執行期效能引擎與規則邏輯更新，純翻譯資料包只含字典與 `rules/` 資料，無法單獨升級引擎程式碼。完成後請完整結束並重新啟動 Antigravity 以載入新版套件。

## 3.8.4 — 2026-11-30

### Antigravity 2.36 介面與台灣用語

本版以實際 Antigravity v2.36.0 安裝檔內的靜態頁面資源重新建立介面基準，共 2,894 個字串。相較 v2.35.2 新增 167 個、移除 13 個，並在基準中保存來源資源的大小與 SHA-256，方便重現檢查。這次新增 145 個精確字典詞條，補齊動態消息、討論串、機密資料、環境變數、計畫核准及組織外掛程式原則等介面，另以宣告式規則處理計數、附件提示及工具輸出省略說明。

掃描工具新增本機靜態資源模式，不需要啟動應用程式或讀取登入權杖。未提供完整版本、參數錯誤或掃描結果為空時，不覆寫既有基準。使用本機模式前，維護者須先核對來源應用程式版本；工具只檢查版本格式，不會從任意 JavaScript 檔案推定官方版本。靜態字串掃描仍有範圍限制，不能代替每個帳號功能與第三方外掛的實際畫面驗收。

### 執行期隔離與上游採納

- 對照上游 `2a58773` 的外掛隔離、工具介面與更新批次處理，採納能通過反例測試的做法。修正外掛程式名稱、側邊面板標題及受保護區域的提示屬性，避免名稱恰好與一般介面詞條相同時被誤譯。
- 第三方頁面不能只靠相似的蜂群 DOM 標記取得內建介面的翻譯處理。工具欄位標籤依實際 2.36 結構辨認，保留程式碼、工具實際內容、思考正文、使用者輸入與明確禁止翻譯區域的保護。
- 同一批 DOM 更新去除重複及祖孫走訪，減少不必要的翻譯工作。更新節點的情境快取，處理介面節點在外掛名稱與一般介面之間移動的情況，並保留既有中文空白修正。
- 原生選單保留本專案的大小寫精確比對與自有屬性查詢，不採納上游會把 `constructor`、`__proto__` 等名稱誤判為字典內容的查詢方式。新增反例測試防止後續回歸；這些測試鎖定選單顯示文字與識別字的正確性。

### macOS 完整性與異常復原

整合先前尚未合併的背景守護修復。守護程式換入繁中 ASAR 後，會在簽署前同步 `Info.plist` 中的 ASAR 完整性雜湊。舊版守護只替換 ASAR，可能留下官方原檔的雜湊，導致開啟完整性驗證的應用程式拒絕載入。

復原依據會在正式交換前保存。發生簽署失敗或執行中斷時，先核對 ASAR、資訊檔與復原紀錄，再決定是否還原；偵測到官方更新競爭或無法辨識的完整性資料時，保留副本並停止自動寫入。手動安裝器也不再略過資訊檔更新失敗後繼續宣告簽署成功。

回歸測試改為明確注入快取清理替身，修正既有測試可能清理使用者真正 Electron 快取的隔離缺口。官方 macOS 資源的 CI 驗證擴充至守護流程與簽署前完整性核對；使用替代簽署函式的檢查不代表已驗證完整 App 的真實簽章。

### Windows、發布與升級方式

保留 v3.8.3 的 Windows 隱藏視窗啟動方式、一般使用者最低權限與安裝前啟動檢查。先前六次自然排程觸發及重新啟動的實機結果仍是該機制的驗收依據；本版另執行跨平台回歸，不重複宣稱所有防毒政策或 Windows 環境皆已實測。

兩份 README、AI 安裝導引、文字規範、發布指南與套件版本同步更新。發布流程使用新的版本標籤，保留既有正式版本，並核對唯一純翻譯資產與 GitHub 原生原始碼壓縮檔。開發用的 `@electron/asar` 更新至 4.3.4，修補其相依套件的已知中度風險；保留 Node.js 22.12.0 的最低版本要求，安裝與執行期仍不需要外部相依套件。

**請下載本版的 Source code (zip)，完整解壓縮後重新執行安裝器，並同步或重新安裝既有背景守護。** 本版包含執行期及守護程式修正，純翻譯自動更新無法代替升級。Windows 使用者請保留新版套件的固定資料夾，待排程已改指向新版且實際執行成功後，再移除舊資料夾。完成後須完整關閉並重新開啟 Antigravity，才會載入新的介面資源。

## 3.8.3 — 2026-11-30

### Windows 背景守護修復

- 改由 Windows 內建的 Windows Script Host 啟動本機 Node.js。排程每五分鐘執行一次，以登入使用者的最低權限隱藏命令列視窗，並等待巡檢程序結束。補齊背景重建及子程序的視窗隱藏設定。
- 安裝排程前會先驗證啟動器與 Node.js 是否可以正常執行。若 Windows 安全政策阻擋啟動鏈，便停止註冊，不會退回直接呼叫 Node.js 的黑窗模式，也不會提高排程權限或關閉防毒軟體。
- 保留固定的本機守護指令碼路徑，拒絕不合法或可能被展開的路徑字元。將排程註冊結果與實際執行結果分開檢查，以便使用者查閱工作排程器與日誌排除問題。
- Beta 實機測試期間，共六次自然排程觸發，未觀察到可見黑窗，排程皆以結果代碼 0 結束。重新啟動 Windows 與完整關閉、重新開啟 Antigravity 後，排程與介面仍正常。

### 上游同步與台灣繁體中文校訂

- 參考上游最新提交（含 PR #69），補齊原生應用程式選單、右鍵選單、工具呼叫欄位與執行狀態等介面翻譯，並依本專案體例校訂台灣用語。
- 外掛程式名稱及第三方側邊框架保留原文；內建蜂群面板仍可翻譯。工具呼叫的標籤與實際內容分開處理，不解除程式碼、使用者內容、思考強度標籤及明確禁止翻譯區域的保護。
- 支援 Antigravity v2.36.0。GitHub macOS 測試環境取得官方安裝映像檔，核對 SHA-256 與應用程式版本後，將 ASAR 複製至獨立暫存資料夾，完成重建、語法檢查、注入標記與原始備份雜湊驗證。這項測試不啟動應用程式，也不變更使用者的安裝環境。本次尚未重新掃描完整的新版靜態介面字串，掃描基準仍保留 v2.35.2；新增介面依上游變更及回歸測試驗證。

### 升級方式

請下載本版 GitHub 發布頁面自動產生的 **Source code (zip)**，完整解壓縮後重新執行安裝器。Windows 背景守護使用者須將套件保留於固定本機資料夾，並以一般使用者身分重新安裝背景守護。純翻譯包不含程式碼與排程修復；已安裝 v3.8.3 Beta 的使用者也須手動升級至本版。

## 3.8.2 — 2026-11-27

- **適配 Antigravity v2.35.2**：v2.35.2 的靜態介面字串與 v2.35.1 相同（2740 條），主行程與執行期各處注入點照常套用。README、風格指南與介面字串基準（`scripts/ui_strings_baseline.json`）改記為 v2.35.2。
- **共用鎖不會同時交給兩個處理程序**：
  - v3.8.1 回收殘留鎖與釋放鎖時，先把鎖目錄改名移開再核對。兩個處理程序同時回收同一把殘留鎖時，後到的一方可能移走另一方剛建立的新鎖，第三個處理程序趁空檔建立鎖，結果兩方都以為自己持有鎖。`src/run_lock.js` 改為刪除前先取得 `<鎖>.guard`，在 guard 內重新讀取，確認仍是同一把、仍是殘留才刪除；新鎖只能在鎖不存在時建立，確認之後到刪除之前，鎖不會被換掉。持有 guard 的處理程序被強制結束時，guard 停留超過一分鐘即視為殘留並清除。
  - 安裝器寫入守護程式的狀態收據前，逐一確認仍持有該執行目錄的鎖。鎖已被守護程式接手（例如系統睡眠讓心跳停止超過 30 分鐘）時不寫收據並提示，下次排程會重新比對。收據先寫入唯一名稱的暫存檔再改名取代，原位置被換成連結時不會寫進連結指向的檔案。
- **以 root 執行時不跟隨使用者可控的連結**（系統層守護與經 sudo 執行的安裝器；使用者層守護不受影響）：
  - 系統層守護的 `.watcher-state` 留在 root 名下。v3.8.1 與更早版本每次執行都會把它和第一層項目交給 App 的擁有者，root 之後在其中建立的暫存檔、暫存目錄與鎖都可能被換成連結；升級後第一次執行會收回擁有者，並移除其他人的寫入權限。狀態收據改寫入唯一名稱的暫存檔，不再固定使用 `<雜湊>.json.tmp`。
  - 狀態目錄與 App 位於同一個檔案系統時（一般安裝皆是），替換 `app.asar` 用的暫存目錄改建在 root 擁有的狀態目錄，不再建在使用者擁有的 `Contents/Resources`。`app.asar.bak` 的改名與正式檔案的原子交換，改在執行開始時核對過的同一個 `Resources` 目錄內以相對名稱進行；App 或 `Contents` 在途中被換成連結時中止，不會把檔案搬進其他目錄。
  - 刪除暫存目錄改用 `/bin/rm`（依實體路徑走訪，不跟隨連結）；清除使用者家目錄裡的 Electron 快取改以 App 擁有者的身分執行。
  - 經 sudo 執行的安裝器同步使用者層守護的執行目錄時，先以不跟隨連結的方式確認執行目錄，再以相對名稱複製、刪除與建立子目錄，並交給目錄的擁有者；執行目錄或 `.watcher-state` 本身是連結時略過並提示。建立鎖時以「..」確認鎖目錄位於核對過的 `.watcher-state`，收據也只寫入同一個目錄。清除家目錄裡的 Electron 快取改以原本的使用者身分執行。
  - 一鍵安裝與還原捷徑以 sudo 執行安裝器改寫 App 時，開始時先確認 `Contents/Resources`、`Contents` 與 App 資料夾不經連結即可到達並記下身分，之後只在同一個目錄裡以相對名稱操作：`app.asar`、`app.asar.bak` 與 `Info.plist` 先寫入唯一名稱的暫存檔再改名取代，交給目錄的擁有者；讀取時不跟隨連結，只接受一般檔案。建置、回滾與還原用的暫存目錄改建在 root 擁有的 `/private/var/tmp`，不再建在 `Contents/Resources`；找不到其他使用者無法替換的暫存位置時中止安裝。v3.8.1 與更早版本的暫存目錄建立後可被換成連結，root 寫入的 `source.asar`、`previous.asar` 等檔案會落到連結指向的目錄；簽章失敗而還原時，`Contents` 若在簽章途中被換成指向其他 App 的連結，root 會把 `app.asar` 與 `Info.plist` 寫進那個 App，`Info.plist` 本身被換成連結時，plist 內容會寫進連結指向的位置。
  - 重新簽章改以 App 擁有者的帳號與主要群組執行（安裝器與系統層守護；App 屬於 root 時照舊以 root 執行）。codesign 會原地改寫各層 `_CodeSignature/CodeResources`，`_CodeSignature` 被換成連結時照樣跟隨，以 root 執行就能在任何目錄寫入 `CodeResources`。安裝器與系統層守護都先核對 App 資料夾仍是開始處理時記下的同一個，再切換進去執行簽章；安裝器的 `xattr` 與 `codesign` 改以 `/usr/bin` 下的絕對路徑執行，不經 shell。`xattr` 加上 `-s`，不再跟隨 App 裡指向套件外檔案的連結（原本會清除套件外那個檔案的擴充屬性）。以暫存複本實測：App 裡的執行檔屬於 root 時，以擁有者身分簽章照樣成功，codesign 另建新檔取代、原檔不變；`CodeResources`、`_CodeSignature` 或 `Contents/MacOS` 擁有者不可寫時簽章失敗，照舊還原原始檔案。
  - 安裝器以 root 執行時，不再把 `/usr/local/bin`、Homebrew 與家目錄裡各版本管理工具的目錄補到 `PATH` 最前面，沿用一鍵捷徑排好的系統目錄。
- **清除中斷執行留下的暫存目錄**：
  - 背景守護被強制結束時，狀態目錄會留下 `stage-*`（內含整份 `app.asar`，可達數十 MB），之後不會再被清理。暫存目錄名稱改為帶入建立者的處理程序編號，每次執行開始時清除建立者已結束的目錄；舊版建立、名稱沒有處理程序編號的，超過一小時未變動才清除；建立者看似仍在執行時，超過一天才清除。連結與其他檔案不碰，復原用的 `recovery-*` 目錄保留。
- **升級方式**：本版修正位於背景守護、安裝器與 `src/run_lock.js`，需下載 `v3.8.2` 原始碼重新執行安裝；使用一鍵安裝捷徑時，會一併更新已安裝的使用者層與系統層背景守護。純翻譯資料包不含這些修正。

## 3.8.1 — 2026-11-26

- **修正 Antigravity v2.35.1 的介面跑版與誤譯**：
  - v2.35.1 沒有載入 Google Symbols 圖示字型，內建 SVG 表缺少的圖示會直接顯示圖示名稱。`src/preload_runtime.js` 改為圖示名稱一律不翻譯（原本 `comment` 會被字典譯成「評論」），並為 `comment`、`format_quote`、`laptop_shield`、`restore_page` 補畫 SVG，寬高用 `1em` 跟隨原本的字級；按鈕只靠圖示名稱提供無障礙名稱時，SVG 帶著同一名稱。
  - 輸入框下方的權限預設膠囊鈕改用短標籤（預設、自動、極速、請求審查、全機），不再以雙語括號譯名擠壓同列的模型選擇鈕。
  - 動態規則模板的中文與填入的中文譯名相鄰時，刪去中間的半形空格（「移至 封存」改為「移至封存」）；填入英文時保留空格。
  - `rules/runtime_rules.json` 新增 7 條動態規則，涵蓋「Show N more subagents」「+N more (Show all)」「Stop N items?」「Relaunch … to finish Screen Recording.」、自動化建立代理的權限提示與「See …: 網址」；工具數量另支援單數「1 tool」與「· sign in for more」後綴。
  - React 拆成多個文字節點的句子改為整句翻譯，包括電腦操作權限引導、自動化排程摘要、自動化代理的權限說明、外掛程式找不到項目與執行中項目的批次選取列；兩側都是中文、且至少一側是本套件翻譯的中文時，收掉夾在中間的空白節點，使用者內容與作者刻意留的空白不動；React 之後重用或刪除節點、把兩側換成英文時，會還原這個空白。
  - 譯文片段自帶的前後空白原本是替英文名稱留的，緊鄰中文時改為拿掉：外掛或專案名稱是中文時顯示「由我的外掛建立的代理」，不再是「由 我的外掛 建立」；名稱換回英文時恢復空白。名稱由使用者命名，剛好與字典詞條相同（例如名為 Settings 的外掛）也不翻譯；譯文靠空白的一側是英文、數字或符號時保留空白（「遵守 Google 隱私權政策」「設定 - 一般」），可編輯區域的內容不動。
  - 「Show 3 more」不再自行補上「...」，原文用「…」時譯文也用「…」；`Open the Swarm UI`、`Add to chat input` 這類以「動詞＋冠詞／介系詞」開頭的英文片語保留原文，不再只翻動詞而成為「開啟 the Swarm UI」；蜂群分頁標題改為「蜂群」，與關閉鈕一致；歷史對話列的標題比照側邊欄隔離，不經字典翻譯。
- **主行程補丁補齊 v2.35.1 的改動**：
  - 選單補上 `Reload`、`Force Reload`、`Substitutions`、`Speech` 等 10 個項目。
  - `dist/remote/sshPrompts.js`：按鈕加上 class 後的新錨點、頁面語系、「Connecting to」提示，以及密碼、驗證碼、主機金鑰、ssh-agent 等提示標題。
  - 新增通行金鑰掃碼視窗（`dist/cablev2.js`、`dist/qrEncoder.js`）、彈出視窗右鍵選單、視窗標題的安全標籤與連線資訊內容，以及 WSL 發行版已移除的訊息。
  - `dist/remote/signInCallback.js` 的「Sign in again from Antigravity.」在 v2.35.1 出現兩次，原本只替換第一處，改為全部替換。
  - 背景守護以已繁中化的 `app.asar` 重建時，`updater.js` 不再誤報「找不到插入點」。
  - SSH 遠端連線流程原本整段是英文。新增 `REMOTE_TEXT_TABLES` 對照表，翻譯 `dist/remote/` 下五個檔案：連線畫面的進度狀態、連線失敗對話框與斷線頁面的錯誤說明，以及 SSH 主機與設定檔的格式檢查訊息；設定檔訊息依中文語序改寫句型。給 AI 代理看的錯誤碼訊息與只寫入記錄檔的字串保留英文。
  - SSH 錯誤對話框補上「無法停止 SSH 伺服器」「登入失敗」標題，以及細節欄的「錯誤代碼」「記錄檔」「回報」標籤。
  - Windows：WSL 開啟資料夾的提示與伺服器安裝失敗訊息；IDE 安裝導覽畫面補上翻譯。
  - 原生頁面（安裝導覽、登入回呼、SSH 驗證、斷線頁、通行金鑰視窗）的 `lang` 一律宣告 `zh-TW`，簡中模式也不再改宣告 `zh-CN`。
- **字典校訂**：
  - 統一大小寫寫法不同、譯法卻不一致的詞條（繁中 40 組、簡中 20 組），並移除撐寬按鈕的英文括號譯名（如「極速模式 (Turbo Mode)」「匯出成品 (Artifact)」）。「New Tab」與「New tab」分屬動作與名稱，維持兩種譯法。
  - 修正錯字與誤譯：「復製圖片」改為「複製圖片」、「結束登入」改為「登出」、「Side Question Selection」改為「針對選取內容側邊提問」；「Loading Antigravity」改回「正在載入 Antigravity」，保留品牌名（體例 4.3）。
  - 外掛與功能名稱保留原文（上游 #63）：`Chief of Staff`、`Concierge`、`Data Agent Kit`、`Google Workspace`、`Google Developer Knowledge` 不再翻譯，句中的名稱也一併保留（如「已傳送給 Chief of Staff」）。簡中字典原本把兩處 Chief of Staff 誤用為 Concierge 的譯名「语音助手」，一併修正。
  - `scripts/compare_dicts.js` 新增重複鍵檢查：`JSON.parse` 遇到重複鍵只保留最後一個值，先寫的譯文會無聲失效。檢查逐字元掃描，單行 JSON 也查得到。
  - 與上游同步：補上 13 條由伺服器提供的模型說明與狀態提示（如「Leaving Soon」「代理執行時無法變更模型」「Cannot start best-of-N mode: …」、帳戶方案限額說明），沿用本專案體例，Best-of-N 保留原文。`applied`、`chosen`、`failed`、`move`、`never`、`resolve`、`self` 七個短詞的小寫寫法不再翻譯，避免識別字與狀態值被譯成中文；開頭大寫時照常翻譯。
- **背景守護與還原捷徑**：
  - `auto_localize_watcher.js` 在日誌超過 5 MB 時改名保留一份舊檔（`autolocalize.log.1`），避免每 5 分鐘一次的檢查讓日誌無限增長；排程與手動執行同時輪替時以鎖確保只改名一次，不會蓋掉完整的舊日誌。持鎖的處理程序中途結束時，殘留的鎖會在逾時後回收，輪替不會因此停擺。
  - `點兩下還原官方英文.command` 補上 Homebrew 的 `node` 路徑，避免提權後找不到 `node`。
- **提權安全**：安裝、還原、卸載守護三個點兩下捷徑與 `install_macos_autowatcher.sh` 以 `sudo` 提權時，`PATH` 只放系統目錄（排在前面）與 `node` 所在目錄，`sudo`、`env`、`bash` 都以絕對路徑呼叫。六支 macOS 腳本直接以 root 啟動時，第一步就把 `PATH` 換成系統目錄，之後才執行其他指令；傳入的 `PATH` 只用來找 `node`。原本安裝捷徑把使用者整條 `PATH` 交給 root，排在前面的可寫目錄裡若有同名程式，會以 root 身分執行。
- **背景守護與安裝器的鎖**：兩者改用同一套鎖（`src/run_lock.js`），持有期間定時更新心跳，慢速下載翻譯包不會被誤判為殘留；只有持有的處理程序已結束，或心跳停止超過 30 分鐘（v3.8.0 建立的舊鎖為兩小時）才回收；重新簽章等同步工作或系統睡眠期間心跳會暫停，30 分鐘內不會被接手。回收時先把鎖移開、確認是同一把才刪除，不會誤刪其他處理程序剛建立的新鎖；釋放前先確認鎖仍屬於自己，已被接手就不碰；替換 `app.asar` 前也會再確認鎖仍屬於自己。系統層守護以 root 變更擁有者與權限時，不跟隨符號連結、略過硬連結。
- **發布相容性**：
  - 本版修正多數位於 `src/preload_runtime.js` 與主行程補丁，需下載 `v3.8.1` 原始碼重新執行安裝才會完整生效；純翻譯資料包只帶入字典與 `rules/runtime_rules.json`。

## 3.8.0 — 2026-11-25

- **全面適配 Antigravity v2.35.1 並接續上游進度**：
  - 合併並以台灣繁體中文體例與 `schemaVersion: 2` 架構校訂上游（`qqxpee/antigravity2-cn` `PR #56` 後至 `1f4e9ea`）與本機 `v2.35.1` 掃描所得之全部新介面詞條（共 115 筆 static 鍵值，涵蓋 **Inbox Mode / Working Section / Resolved** 收件匣工作區、**Dictation languages** 語音聽寫設定、**Plugin permissions** 外掛程式權限管控、**Coordinators / Orchestrator** 模型選擇與音訊／影片／檢視器提示等，改「供團隊使用」「於…」「已發布」「點選」等台灣用語以完全通過 L0 與 `compare_dicts.js`）。
  - 於 `rules/runtime_rules.json` 新增 70+ 條純資料動態規則及 `Applied (.+)`／`Show (.+)` 屬性規則；`src/preload_runtime.js` 補齊 `lookupDict`／`ENTITY_NOUN_MAP`／`translateNoun`、AI 點數含逗號數字、配額重設倒數、模型重試、`Best-of-N` 與 `Generation Steps` 等多分支／碎片節點翻譯，並補足 `Build API. Show/Hide plan`、`Error:`、`View site information` 與 `{label}: {N} tokens` 等額外規則。
- **補全 `v2.35.1` 原生主行程對話框與 HTML 頁面補丁**：
  - `src/main_patches.js`、`src/asar_patcher.js` 與 `localization_engine.js` 新增支援 `dist/remote/disconnectedPage.js`（SSH 斷線重連頁面）、`dist/remote/signInCallback.js`（遠端登入回呼頁面）與 `dist/browserStream/capturePage.js`（瀏覽器串流擷取頁面），並保留 `v2.34.0` `dist/computer/hud*.js` 向下相容。
  - 補全 `dist/remote/remoteManager.js` 於 `v2.35.1` 新增且尚未翻譯的對話框：`['Allow', "Don't Allow"]`、麥克風授權詳細說明、`['Continue', 'Cancel']`、`Finish this sign-in on ...`、`['Restart', 'Later']`、SSH 伺服器狀態（`agent or task`／`still runs Antigravity server`）、SSH 設定檔錯誤提示與 `Shared home directory` 三分支說明。
- **Node.js 版本檢查與升級防呆（回應上游 Issue #65）**：
  - `localization_engine.js` 新增前置 `checkSupportedNodeVersion()` 檢查（拒絕 Node `< 20` 並提示升級至 Node 22.12.0+ 與檢查 `PATH`），防止舊版 Node 執行 `--check` 時於 `?.` 可選串連語法報錯中斷。
- **Windows 背景守護免管理員授權與 AI 小白友善安裝引導**：
  - `auto_localize_watcher.js` 的 `buildWindowsTaskXml()` 移除必須具備系統管理員權限才能註冊的 `<LogonTrigger>`，保留每 5 分鐘 `<TimeTrigger>`（搭配 `StartWhenAvailable=true` 與 `LeastPrivilege`），一般使用者於 `%LOCALAPPDATA%` 路徑註冊背景排程不再觸發 `Access is denied`。
  - 重寫 `AI_INSTALL_GUIDE.md` 選項 1～4 與異常指引為程式小白可懂的白話說明（隱藏內部 CLI 參數與技術術語），並在 Windows 遇權限不足時優先引導透過 PowerShell `Start-Process -Verb RunAs` 直接跳出原生 UAC 確認視窗，避免使用者誤在 Antigravity 介面側邊欄按右鍵卡關。
- **發布相容性**：
  - 純翻譯資料包設為 `--min-engine 3.7.3 --max-engine 3.8.0`（`schemaVersion: 2`），既有 `v3.7.3`／`v3.7.4` 背景守護使用者可自動接收新字典與 `rules/runtime_rules.json`；欲取得 `dist/remote/*` 與 `src/preload_runtime.js` 多分支／碎片更新，請下載 `v3.8.0` `Source code (zip)` 重新執行安裝。

## 3.7.4 — 2026-11-23

- **納入 Jserv《資訊科技詞彙翻譯》資工分艙標準並校訂衝突詞條**：
  - 參照 Jserv《[資訊科技詞彙翻譯](https://hackmd.io/@sysprog/it-vocabulary)》，僅採技術詞源考據、反概念塌縮、反機械對應與音譯防誤導四項方法論審校詞庫（維持科技領域專屬界線，不將專業用語強套至一般語境）。
  - 修正 `dicts_tw/page_main.json` 與 `dicts_tw/page_mcp_knowledge.json` 計 14 處術語衝突與一致性落差：10 處圖學與網頁 `render`「渲染」統一改為「算繪」；`Running processes...`「執行中的程序」修正為「執行中的處理程序」；`traversing real relationships`「周遊真實關聯關係」對齊圖論標準譯為「走訪真實關聯關係」；2 處 `Chief of Staff` 語音狀態殘留「語音助手」統一改回「幕僚長」。
  - `scripts/compare_dicts.js` 新增資工違禁詞守護（`渲染`、`哈希`、`遍歷`、`鏈表`、`套接字`、`疊代`、`命令行`、`硅`），`docs/LOCALIZATION_STYLE_GUIDE.md` 同步補齊對應規範與體例表。
- **修復 macOS `codesign --verify --deep --strict` 資源密封失效缺陷（P0）**：
  - `localization_engine.js`（`install20`、`restore20`）原在 `resignAppOnMac` 簽署完成後才移除 `Contents/Resources/` 內的 `.antigravity-localize-*`／`.antigravity-restore-*` 暫存目錄，`auto_localize_watcher.js` 亦在 `sign()` 之後才刪除 `.autolocalize-*` 目錄，導致 macOS 檢查出現 `a sealed resource is missing or invalid`。
  - 修正執行時序：在喚起 `codesign` 之前先行清空 `Contents/Resources/` 內的暫存目錄；僅於簽署失敗觸發回退時按需於記憶體寫回官方原檔，回退重簽前同樣清理暫存目錄。
- **回歸測試與發布相容性**：
  - 新增 `install20`、`restore20` 與背景守護 `sign` 階段零暫存目錄殘留的單元測試，確保 macOS 資源密封不因暫存清理受損。
  - `v3.7.4` 純翻譯資料包設為 `--min-engine 3.7.3 --max-engine 3.7.4`（`schemaVersion: 2`），既有的 `v3.7.3` 背景守護使用者可自動接收本次字典修訂；macOS 使用者若需同步套用 `codesign` 密封修復，請由 GitHub 下載新版原始碼重新部署。

## 3.7.3 — 2026-11-22

- **規則全資料化自動更新架構（`schemaVersion: 2`）**：
  - 新增純資料規則檔 `rules/runtime_rules.json`，將動態句型樣板（22 條 `dynamicRules`）、屬性提示樣板（21 條 `attrDynamicRules`）、蜂群／蜂巢作用域對照表（76 筆 `scopedMaps.swarm`）及不翻譯保護清單（`lowerWordsExclude`、`modelEffortLabels`、`slashCommands`）抽離至宣告式 JSON。
  - 日後發布新詞條或動態句型改寫，已安裝 `v3.7.3` 背景守護的使用者無須重新下載主程式，即可隨純翻譯包自動更新並生效，維持零可執行程式碼遠端載入政策。
  - `scripts/auto_updater.js` 與 `scripts/build_translation_pack.js` 向下相容 `schemaVersion: 1`，並在 `schemaVersion: 2` 支援封裝、驗證與套用 `rules/runtime_rules.json`。
  - `auto_localize_watcher.js`、`localization_engine.js` 與 `install_macos_autowatcher.sh` 同步將 `rules/` 納入 `recipeHash`、守護快照同步與安裝流程；`scripts/compare_dicts.js` 新增 `compareRules()`，以同一套簡體字殘留與台灣禁用詞檢查稽核 `rules/` 內容。
- **安全與升級生命週期強固**：
  - `src/rules_schema.js` 與 `src/preload_runtime.js` 同步施行 ReDoS 結構防衛，強制規則首尾完整錨定（`^...$`）、禁用反向參考與環視、阻擋可重複交替與巢狀量詞群組、限制無界 `.*`/`+.` 萬用字元數量上限，並在執行期限定 1000 字元比對上限，不使用 `eval` 或 `new Function`。
  - `localization_engine.js` 引入 `safeEmbedJson()` 與單次掃描佔位取代，避免字典或規則內含佔位符、`<`/`>`/`/` 或結束標記造成語法破壞或 Sidecar 擷取截斷。
  - `validateTranslationPack()` 改於讀取 manifest 前優先檢查軟連結與檔案型態，嚴格限定 `schemaVersion: 2` 的 `rules/` 目錄僅可存在單一常規檔 `runtime_rules.json`。
  - 強化過期快取防護：`getActiveTranslation()` 與 `readActiveTranslation()` 核對快取翻譯包不得低於目前引擎版本及相容區間；`prepareMacWatcherSync()` 於 macOS 手動升級同步守護時自動清除 `<= sourceVersion` 的過期 `active_translation.json`。
- **Antigravity `v2.34.0` 全量漏譯補齊與診斷強化**：
  - 補齊 `Offloads routine steps to a faster executor. Same quality, fewer tokens used.` 等動態模型分流句型、剩餘 JSX 樣板與字典詞條（含 `Unlock the power of agent swarms.`、`Worktree Name`、`Show 5`／`Show 10`、`Answered:`、`Branch, current:`、`+\d+ attachments`、`Detached at` 等），並保護小寫 `Thinking effort` 維持英文原文。
  - 新增 4 支主程序 ASAR 原生補丁：`dist/computer/hud.js`、`dist/computer/hudState.js`、`dist/computer/hudAgents.js`（AGY 桌面監視面板）與 `dist/remote/sshErrorText.js`。
  - 修正 `scripts/dev_tool.js` 在 `v2.34.0` `language_server` 改用 `--read_host_bridge_token_from_stdin` 導致 `--csrf_token` 為空時靜默略過 RPC 探測的問題，改為明確印出提示。
- **回歸測試與發布文件同步**：
  - 全套自動化測試擴增至 97 項，新增涵蓋佔位符逃逸、8 種 ReDoS 攻擊樣式、軟連結、保護詞移除、`recipeHash()` 失效與過期翻譯包清除之驗證。
  - 同步更新 `README.md`、`README_TW.md` 與 `docs/RELEASING.md` 說明純資料 `rules/` 更新範圍。

## 3.7.2 — 2026-11-21

- 背景守護接續復原：回退失敗時保存具 SHA-256 的復原檔與紀錄。每次既有五分鐘排程先核對正式 ASAR，再嘗試恢復並重套繁中。權限問題解除後可自動接續；遇到不明版本、檔案損毀或多次官方更新衝突時，保留復原材料並記錄人工核對需求。
- 純翻譯資料自動更新與程式碼自我升級徹底移除：
  - 守護程序僅同步 `dicts/` 與 `dicts_tw/` 純文字字典及非執行型 manifest，永不自我更新可執行程式碼。
  - 徹底移除 `selfUpdateWatcher`、`applySelfUpdateAtomic` 及相關寫入路徑，程式引擎與守護腳本更新均由使用者手動下載安裝。
  - 停用自動更新方式為標準卸載守護程序，無須額外設定開關。
- Google ShipIt 官方更新競爭防護（P0-01）：
  - 引入跨平台原生原子交換機制（macOS `renamex_np(RENAME_SWAP)`、Windows `ReplaceFileW`、Linux `renameat2(RENAME_EXCHANGE)`）。
  - 原子交換後核對被換出的 ASAR。若偵測到官方更新，會嘗試換回官方檔案；恢復失敗時保留原始檔案並記錄復原位置。
- 官方 ASAR 備份安全強制守門（P0-02）：
  - 備份寫入後執行 `fsync`，並以原子方式置入 `app.asar.bak`；Windows 同步失敗會中止套用。
  - 備份寫入失敗（如磁碟空間不足 ENOSPC）或讀回驗證雜湊不符時，立即終止流程，正式 `app.asar` 保持未修改狀態。
- GitHub Release 發布安全隔離與預檢閘門：
  - 針對舊版 v3.7.1 任意 ZIP 選取漏洞，建立 Release Assets 唯一性規範：有且僅有單一純翻譯包，嚴禁夾帶可執行程式 ZIP。
  - 完整程式升級一律經由 GitHub 自動生成之 Source code (zip) 取得。
  - 實作 `scripts/check_release_assets.js` 與 GitHub Actions 預檢工作流程，發布前嚴格驗證資產唯一性、SHA-256 與引擎相容性。
- 一鍵還原自動卸載守護聯動：
  - 雙平台（macOS `點兩下還原官方英文.command` 與 Windows `點兩下還原官方英文.bat`）在還原官方英文前，自動偵測並停止/卸載背景更新守護排程，隨後安全還原 `app.asar`，一鍵乾淨復原，避免 5 分鐘內自動重新繁中化。
- 開源專案資產治理與體例規範：
  - 補齊標準 MIT `LICENSE` 檔案與 `package.json` 授權標示。
  - 清理內部除錯提示詞、私有代理伺服器配置（`.cursorrules`、`.clinerules`）與本機 AI 維護規範（`AGENTS.md`），健全 `.gitignore`。
  - 整併測試目錄為單一標準 `test/`，並確立開源發布指南（`docs/RELEASING.md`）。
  - 修復 GitHub 網頁端 GFM 粗體語法解析問題，規範全形標點置於粗體標記外部，避免破版。
- 跨平台權限安全（macOS & Windows）：
  - macOS 完善 LaunchAgent / LaunchDaemon 互斥鎖定（`run.lock`）與安全卸載。
  - Windows 工作排程嚴格採用 `LeastPrivilege` 最低權限，遇 `Program Files` 限制乾淨提供管理員手動指引，杜絕失控重試與提權風險。
- 配額重設組合文案、地區限制提示與 v2.33.0 / v2.34.0 全量詞條補齊：
  - 修復 `Weekly limit, resets in 5d 22h`、`Daily limit, resets in ...`、`5h limit, resets in ...` 等合併配額倒數節點，統一繁中「每週上限／每日上限／每月上限」用詞。
  - 補齊 `Your current account is not eligible for ..., because it is not currently available in your location.`、`This account is not eligible for Antigravity.`、`Your current region is not supported.` 等地區不支援與帳戶資格限制動態規則，以及登入錯誤頁 `Further action is required to use`、`Verify` 與 `常見問題（FAQ）` 連結。
  - 同步 Antigravity `v2.33.0` 與上游 `v2.34.0` 共 132 組介面詞條（涵蓋科學研究引導卡片、`Orchestrator Model`、`Executor Model`、側邊欄自訂與預覽隱私政策），並校訂被動語態與台灣開發者用語。
  - 擴充 `scripts/dev_tool.js` `scan-ui` 掃描遠端 RPC 動態文字（`GetUserStatus` 與 `RetrieveUserQuotaSummary`），補齊模型選擇器說明（`The original Gemini 4 model for advanced workflows`）、多群組模型與獨立配額池提示（Argon／Ultra／Pro）、`5-hour` 與各週期配額上限／觸頂重設句型，以及導入角色名稱 `Design`（同步將小寫 `'design'` 加入 `LOWER_WORDS_EXCLUDE` 避免誤改英文正文）。
  - 補齊 `v2.34.0` 蜂群／蜂巢（`swarm_board` / `hive.js` / `app.js` / `index.html`）圖例與動態狀態翻譯，涵蓋 `Tasks done`、`Message just sent`、`Waiting on`、`Hive`、`Zoom in`、`Fit the whole swarm`、`Working for @...`、`Waiting on @...`、`N of M done`、`N working/waiting/stuck/done`、GIF 匯出進度與主介面計時器／子代理執行狀態（同步將 `.hv-nm` 納入保護以免誤改蜂巢內成員識別名）。

## 3.7.1 — 2026-11-19

- 徹底解決背景守護程序覆寫新版本問題（四道防回滾架構）：
  - 診斷並修復 macOS LaunchAgent / Windows Task Scheduler 背景守護在手動安裝後數秒內因比對快照雜湊而將新版 `app.asar` 覆寫回舊版的根本衝突。
  - 元數據防偽標記 (`ANTIGRAVITY L10N META`)：在產出之 `app.asar` 中寫入版本號、雜湊與時間戳，使守護程序與安裝腳本能精準判定套件版本。
  - 守護防降級守門：`auto_localize_watcher.js` 偵測到目標檔案版本大於或等於自身版本時自動安全略過，終結回滾。
  - 主動同步快照：安裝程序會自動同步更新 LaunchAgent 快照目錄（`~/Library/Application Support/Antigravity2TW/runtime/`）並重新向 Windows Task Scheduler 註冊當前正確路徑。
  - 多分區 Electron 快取自動清理：安裝後自動清除 5 處快取與多分區 Code Cache，避免 V8 bytecode 與 UI 快取衝突。
- 守護程序自動升級機制 (Self Auto-Updater)：
  - 全新實作 `scripts/auto_updater.js` 並深度整合至 `auto_localize_watcher.js`。
  - 背景守護在定時檢查官方 updates 時，可自動偵測本專案之 GitHub 最新版本，支援嚴格網域白名單與 SHA-256 校驗，自動原子化下載並更新守護程式碼（保留 `node_modules` 與狀態），免去手動更新守護之繁瑣。
- Slash 指令與 Thinking Effort 硬性保護：
  - Slash 指令純英文化：徹底解決 `/goal` 等 Slash 指令被中文化為「目標」而在選單輸入時引發指令解析失敗的問題。白名單保護涵蓋所有 Slash 指令 token（如 `/goal`, `/swarm`, `/boost`, `/learn`, `/schedule`, `/compact`, `/btw` 等），保留純英文指令名稱，僅翻譯說明文字。
  - Thinking Effort 嚴格保留英文：使用者明確指示「Thinking Effort 不修改」，模型選擇器中思考強度等級（`Low`, `Medium`, `High`, `Extra`, `Max`）及 `Thinking Effort` 標籤完全維持官方英文，不被字典或模糊規則篡改。
- 模型提示補齊與 L0 出版級自然繁體中文校對：
  - 補齊最新截圖中漏翻之模型 Tooltip：
    - `"For most deep reasoning and complex problems"` ➔ `"適合大多數深度推理與複雜難題"`
    - `"For speed and efficiency in execution tasks"` ➔ `"適合追求速度與效率的執行任務"`
    - `"Neon that may offload routine steps to Hydrogen. Same Neon-level quality, fewer tokens used."` ➔ `"Neon 可將例行步驟分流至 Hydrogen。維持 Neon 同級品質，消耗更少 Token。"`
    - `"Argon that may offload routine steps to Hydrogen. Same Argon-level quality, fewer tokens used."` ➔ `"Argon 可將例行步驟分流至 Hydrogen。維持 Argon 同級品質，消耗更少 Token。"`
  - 補齊 52 個全新 UI 詞條至 `dicts_tw/` 與 `dicts/`，字典達成 100% 對齊。
  - 徹底依據 L0 出版級標準去除被動式（「被...」）、大陸黑話與空動詞（如「進行...」），校對全數短句，統一正字與半形引號轉全形「」引號。
- 台灣軟體在地化標準體例指南確立 (`docs/LOCALIZATION_STYLE_GUIDE.md`)：
  - 整合 Google、Apple、Microsoft、VS Code 等國際軟體在台灣的在地化行規與體例指南，固化詞彙對照表（如全面採用 VS Code 繁中標準「存放庫」替代「倉庫／儲存庫」）。
  - 在專案規範中建立長久遵循的標準檔案。

## 3.7.0 — 2026-11-19

- 出版級繁體中文體例全面校對與 L0 底線守護：
  - 全面消除大陸用語殘留：「並行」統一校訂為「平行」（涵蓋工作流程指令碼、協調器歡迎語中之「啟動平行工作代理」以及 README 說明）、「定時任務」統一校訂為「排程任務」、「定時器」統一校訂為「計時器」。
  - 徹底移除被動語態「被…」殘留：成品審查設定「被注入內容」優化為主動語境「遭惡意注入的內容」。
  - 統一蜂群 (Swarm) 介面術語體例：修復字典中 Swarm 英文殘留與「蜂群」雙軌混雜問題，UI 介面全數統整為「蜂群」（蜂群看板、蜂群成員、蜂群時間軸、蜂群檢視、未命名蜂群），原生 Slash 命令識別碼保持 `/swarm` 不變。
  - 正字規範與排版空格校準：全面將「發佈」收斂為台灣標準正字「發布」（發布訊息、發布概覽、發布通道），並在 `scripts/compare_dicts.js` 固化違禁詞攔截；修復動態日期與句子拼接處之標點空格瑕疵（消除全形句點後之空格，修正「日」與「起」間誤植空格為標準「日起」）。
  - 修復協調器 (Coordinator) 歡迎語無 `<strong>` 標籤時遺失專案名稱之防禦性容錯。
- 模型選擇器提示文字與訂閱方案標準對齊：
  - 規範化英文原序與中文對稱對應標準：嚴格區分「Pro 與 Ultra」與「Ultra 與 Pro」、「付費訂閱者」（`paid ... subscribers`）與「付費方案訂閱者」（`paid ... plan subscribers`）。
  - 同步對齊並擴充 `formatPlanAudience`、`DYNAMIC_RULES`、`dicts_tw/page_main.json`、`dicts/page_main.json` 及 `test/engine.test.js`，雙向覆蓋 Argon、Carbon、Hydrogen 與 Sonnet 等所有主流模型之帶句點／無句點變體。
- Slash 指令與原生標記白名單保護：
  - 確認所有 Slash 指令（`/swarm`、`/goal`、`/boost`、`/learn`、`/schedule`、`/swarm-autonomous-pipeline`、`/egm-boost` 等）絕對不被翻譯，保留原生指令標記以防觸發異常；指令說明文字全量維持自然出版級台灣繁體中文。
- 專案在地化規範沉澱：
  - 新增專案繁中在地化文字規範與體例指南 [`docs/LOCALIZATION_STYLE_GUIDE.md`](./docs/LOCALIZATION_STYLE_GUIDE.md)，完整沉澱架構原則、L0 標點與去腔體例、名詞對照表、Slash 白名單、動態模板規範與驗收清單，並與 `AGENTS.md`、`.cursorrules`、`.clinerules` 及 `scripts/compare_dicts.js` 形成自動防護機制。
- 適配 Antigravity **v2.33.0**，並整合上游 `qqxpee/antigravity2-cn` 至 `91529e3`：
  - 補齊 v2.33.0 新增介面譯文：內建瀏覽器資料與 Cookie 管理、快速鍵配置方案、麥克風診斷、組合包（bundle）市集、分支提問、`remoteManager.js` 的 5 組 SSH／麥克風／共用家目錄對話框，並新增 `patchWizardHtmlJs()` 翻譯首次導覽視窗。
  - 同步上游 ASAR 標頭校驗、詞邊界取代（`replaceWithBoundary`）、Sidecar／Tray 缺值防護、`restore_page` 圖示保留 React 節點，以及簽署失敗回滾；`scripts/compare_dicts.js` 增加非物件 JSON 檢查。
  - 台灣術語依上游 `805bc52` 校訂。
- 模型選擇器警示與動態下架日期翻譯支援：
  - 新增模型狀態標籤 `Unavailable`（繁體中文：`無法使用`，簡體中文：`不可用`）。
  - 新增動態模型付費可用性與第三方模型移除警示規則，支援各類動態日期（如 `starting on November 30, 2026` 自動在地化為 `自 2026 年 11 月 30 日 起，您目前的方案將不再提供第三方模型存取權限。`），自動因應上游變動時間與不同模型名稱。
- 專案檔案整頓與全面繁體中文命名統一：
  - 清理上游遺留之舊版簡體中文腳本（`双击安装中文汉化.bat`、`双击安装中文汉化.command`、`双击安装繁体中文.bat`、`双击安装繁体中文.command`、`双击卸载还原官方英文.bat`、`双击卸载还原官方英文.command`）與舊版 `README_CN.md`。
  - 全專案批次檔與指令檔統一採用標準繁體中文命名的 8 大腳本（`點兩下安裝繁體中文.bat/.command`、`點兩下還原官方英文.bat/.command`、`點兩下安裝Windows/macOS背景守護.bat/.command`、`點兩下卸載Windows/macOS背景守護.bat/.command`），徹底消除簡繁重複與混淆。
- Windows 交付修復（根因：批次檔 LF 換行與 4-byte Emoji、GBK 編碼、`.ps1` 缺 BOM、防毒啟發式特徵）：
  - 所有 `.bat` 改為純 ASCII、`CRLF`、`chcp 65001`，互動選單與訊息改由 Node.js 輸出；`.ps1` 改為 UTF-8 BOM + `CRLF`；`.gitattributes` 強制 `.bat`／`.ps1` 為 `crlf`、`.command`／`.sh` 為 `lf`。
  - 移除 `proxy_config` DLL 注入（`version.dll`、`dbghelp.dll`、`config.json`）、未執行時的盲目 `taskkill /f` 與 `powershell -ExecutionPolicy Bypass`。
  - 新增 `--install-windows-task`／`--uninstall-windows-task`：以 UTF-16LE XML 透過 `schtasks /create /xml` 註冊排程，依是否為系統管理員決定 `RunLevel`；新增 Windows 寫入權限預檢與 `Program Files (x86)`、`Antigravity IDE` 路徑偵測。
  - 新增 `--interactive`（品牌標題選單）與 `--sync-watcher`。
- 新增 `AI_INSTALL_GUIDE.md` 與 `AGENTS.md`：交給 AI 工具時先唯讀檢查，再由使用者從 1–4 選項決定；README 改以此為首選安裝方式，並修正已過時的說明與失效連結。
- 測試：擴充 `test/windows_deliverables.test.js` 與 `test/engine.test.js`，`npm test` 共 45 項全部通過。

## 3.6.1 — 2026-11-18

- 單次安裝腳本防呆補強：
  - `點兩下安裝繁體中文.command` 新增偵測機制：若本機原本已啟用舊版 macOS 背景守護（`LaunchDaemon` 或 `LaunchAgent`），安裝完成後會自動將該守護同步升級至最新版本，避免舊版守護於 30 秒後將手動升級好的繁中套件覆寫回舊版；同時補齊 Homebrew / `/usr/local/bin` 的 `PATH` 搜尋路徑。
  - `install_macos_autowatcher.sh` 在系統級 `LaunchDaemon` 升級完成後，自動清理已汰換的舊 `runtime.*` 殘留目錄。
  - `點兩下安裝繁體中文.bat` 偵測到已註冊的 Windows 排程 `AntigravityAutoLocalize` 時，於完成畫面主動提示同步更新背景守護。

## 3.6.0 — 2026-11-18

- 同步上游 Swarm Sidecar 修復（`upstream/main` `f4f2005`）：
  - 在 `src/main_patches.js` 的 Sidecar 注入檢查中放行 `plugin://` 協定（支援 `plugin://swarm-auth/...` 等子框架），同步補齊 `tests/installer-regressions.cjs` 驗證案例。
- 根治 macOS 背景守護雙服務互打與安裝腳本缺陷：
  - 修復 `install_macos_autowatcher.sh` 未處理系統級 `LaunchDaemon`（`/Library/LaunchDaemons/com.antigravity.autolocalize.plist`）與使用者級 `LaunchAgent` 並存的問題：自動模式偵測到舊系統級服務時優先接管升級；指定 `--user` 時自動停用舊系統級服務，杜絕新舊服務每 30 秒互相覆寫 `app.asar` 導致介面版本跳動與舊版譯文殘留。
  - 修復使用者模式 `cp -R` 在目標資料夾已存在時產生巢狀目錄的問題。
  - 移除一鍵安裝腳本與守護安裝腳本中對執行期無關的強制 `npm ci` 下載步驟，實現真正零依賴、可離線安裝；同步將 `@electron/asar` 移至 `devDependencies` 並重新校準 `package-lock.json` 與移除跨檔重複鍵值 `"Global Permissions"`，修復 GitHub Actions CI 驗證失敗。
  - `localization_engine.js` 正式支援 `--staging` 參數，跳過暫存階段重複清快取與對暫存目錄誤報重簽名警告；`cleanElectronCache()` 補回 `'Cache'` 目錄清理，更完整消除更新後快取殘留。
- 補齊 v2.32.1 遺漏翻譯與原生 Electron 彈窗：
  - 補強 `dicts/` 與 `dicts_tw/` 靜態缺失詞條（`Authentication required`、`SSH host`、`Reading terminal:`、`Read terminal:` 與無內部連結版 Best of N 說明），並統一 `src/main_patches.js` 繁中術語為「代理」。
  - `src/preload_runtime.js` 新增 40+ 項即時介面動態模板規則（語音選擇標題、麥克風權限提示、瀏覽器下載／導覽封鎖提醒、外掛與技能捷徑、MCP 設定提示、資料夾建立／錯誤彈窗、自動化任務提示、遠端視窗與專案儲存錯誤訊息等）。
  - 主行程原生彈窗新增覆蓋 `dist/deviceChooser.js`、`dist/webauthn.js`、`dist/webviewPopupSecurity.js`、`dist/provisionSplash.js`，並修復 `dist/remote/remoteManager.js` 多行字串拼接導致的漏譯與補齊 `dist/main.js` Dock 選單、`dist/ipcHandlers.js` 複數工作區／下載資料夾對話框、`dist/remote/sshPrompts.js` HTML 提示。
- 測試套件擴充：
  - 自動化單元測試增至 31 項，`node scripts/compare_dicts.js` 與全部回歸測試 100% 通過。

## 3.5.0 — 2026-11-17

- 主行程（Main Process）原生彈窗繁中化：
  - 納入 DOM 無法觸及的原生對話框，新增 `patchMainJs()`、`patchIpcHandlersJs()`、`patchRemoteManagerJs()` 與 `patchSshPromptsJs()` 注入引擎。
  - 覆蓋退出確認彈窗（「確定要結束嗎？可能仍有代理人或背景任務在執行中。」）、WSL 環境與核心依賴錯誤、IPC 工作區資料夾選取器、SSH 終端終止確認與安全性金鑰觸碰提示。
- 根治初次啟動快取延遲：
  - 重構 `cleanElectronCache()`，改為遞迴深度掃描並清除 `Partitions/hub-browser-*/Code Cache` 內之 V8 編譯位元碼，解決應用升級或更新後初次啟動殘留舊版快取（顯示英文或舊翻譯）的問題。
  - 調整守護服務快取清理邏輯，確保更新套用後即刻載入最新繁體中文字串。
- 動態使用者問候語片段匹配修復：
  - 針對 React 在首頁將動態使用者名稱與問候語切割為多個獨立文字節點的結構（`Hey {name}, what should we build today?`），強化 `src/preload_runtime.js` 之後綴片段規則與上下文父節點匹配，完整呈現「嗨 {name}，今天我們要打造什麼？」。
- macOS 背景守護服務（LaunchAgent）校準：
  - 修復 `install_macos_autowatcher.sh` 與守護服務模組同步邏輯，確保 `src/` 模組目錄正確複製並納入監聽。
- 字典與文件專名校準：
  - 補齊 `Global Permissions`（全域權限）等介面詞條；登入介面標題校準為「歡迎使用 Antigravity」並更新最新截圖；全面整理軟體專有名詞體例。
- 測試套件擴充：
  - 單元測試擴充至 30 項跨平台自動化測試（涵蓋主行程原生彈窗注入與動態問候語分詞場景），全數通過。

## 3.4.0 — 2026-11-16

- 適配 Google Antigravity v2.32.1 官方最新介面：
  - 納入 SSH 遠端連線主機（Remote SSH Host）、草稿膠囊（Draft Capsule）、多代理視圖佈局（Stage / Desktop / Grid / Multi-Agent Layout）等新介面繁中化。
  - 補齊終端機沙箱邊界說明、雲端憑證存取提醒、macOS 隱私跳轉與自訂外掛預算提示，繁體中文字典總量擴充至 3,721 條，100% 繁中對齊覆蓋。
- 架構重構與引擎現代化解耦：
  - 核心運行時解耦拆分為模組化架構（`src/preload_runtime.js`、`src/main_patches.js`、`src/asar_patcher.js`），大幅精簡程式碼體積。
  - 引入純原生 Node.js ASAR 解析與修補引擎（`patchAsarArchive` / `validateAsarCandidate`），徹底擺脫外部 `asar` CLI 工具與第三方相依，支援直接記憶體流二進制修補與 SHA-256 完整性校驗。
  - 強化 `src/preload_runtime.js` 中的 `isCodeOrEditor` 安全防護，增強非瀏覽器環境容錯，並保留 `makeFlexibleRegex` 直彎引號動態模糊相容與多子句連續替換機制。
- 測試套件擴充與綠燈通過：
  - 整合上游回歸測試（`installer-regressions.cjs`）與繁中專屬單元測試套件，涵蓋 28 項跨平台自動化測試（macOS / Linux / Windows），全數通過。

## 3.3.5 — 2026-11-14

- 深度修復引擎長句與特殊引號解析缺陷（`localization_engine.js`）：
  - 引入 `makeFlexibleRegex` 動態正規編譯器，自動抹平 DOM 原始文字中印刷體彎引號（`’`、`‘`、`“`、`”`）、省略號（`...` 與 `…`）與任意空白格式差異，徹底根治 `We won’t show you ads` 與 `Antigravity’s agents...` 因引號型態不一致導致的替換脫落。
  - 解除複合節點過早中斷（`break`）限制，支援同一文字節點內多個子句（如 `Help us improve Antigravity.` 與 `Allow Google to collect...`）連續替換，杜絕中英夾雜。
- 完整補齊 NUX 登入新手導覽與條款全句繁中化：
  - 納入完整句子與多種拆分形態（`Customize your experience... what Antigravity says.`、`Antigravity's agents are powerful...`、`Sign up for newsletters... about Antigravity.` 等），在單一節點或多節點情境下均能 100% 呈現道地繁體中文。
- 全量清查並補齊官方 UI 基準中遺漏之 123 條介面詞條：
  - 納入 `page_v231_patch.json`（涵蓋 Apply/Create、關閉分頁、主控台截圖、排隊發送訊息、專案/工作區搜尋、桌面/行動/PWA 模式標籤、常用按鍵等），官方基準 2,296 條詞條達 100.00% 繁中全覆蓋。
- 測試套件擴充至 25 項跨平台自動化測試，全數通過。
- 實作背景自動版本檢測與更新提醒機制（`scripts/auto_updater.js`）：
  - 整合至守護程序（`auto_localize_watcher.js`），每 24 小時定期查詢 GitHub 最新發布版本；偵測到字典或引擎修訂時，主動發出原生系統通知提醒升級，不阻斷前景操作。
  - 於一次性安裝腳本（`點兩下安裝繁體中文.command` 與 `.bat`）完成畫面中加入常駐守護引導說明。

## 3.3.4 — 2026-11-12

- 適配 Antigravity v2.31.0 / v2.31.1 官方介面更新：
  - 新增 `page_v231_patch.json` 繁中修訂字典，補齊協調器（Coordinator）角色面板、設定與多代理任務配置。
  - 補齊 OAuth 授權碼備援登入提示、語音通話摘要（Summarizing call...）、歷史發言角色標記（Agent said / You said）與側邊提問指令（Ask /btw）。
  - 全量掃描驗證 Antigravity v2.31.1 介面 2,296 條詞條，達 100% 完整中文化覆蓋。
- 維護性與跨平台測試：
  - 22 項跨平台自動化測試全數通過（macOS / Linux / Windows）。

## 3.3.3 — 2026-11-11

- 補齊 Antigravity v2.30.0+ 登入與新手導覽（NUX Onboarding）中英夾雜漏譯：
  - 深度適配 React 前端以動態變數拆分字串之 TextNode 架構，補齊 `Customize your experience...`、`'s agents are powerful...`、`Help us improve Antigravity.` 等切斷節點繁中化。
  - 補齊服務條款詳細頁（Terms of Service & Data Use）、隱私權聲明與背景代理運作提示，UI 詞條涵蓋率達 100% 全量覆蓋。
- 根除 macOS 背景守護服務誤開 Finder 視窗之問題：
  - 完善 `localization_engine.js` 重啟守衛，強制在 `--staging` 沙箱模式或 `--no-kill` 時略過用戶端重啟。
  - 嚴格檢驗目標路徑必須為正規 `.app` 應用程式套件（含 `Contents/MacOS`），杜絕暫存資料夾被系統 `open` 指令喚起 Finder 視窗之烏龍。
- 維護性與跨平台測試：
  - 22 項跨平台自動化測試全數通過（macOS / Linux / Windows）。

## 3.3.2 — 2026-11-10

- 適配 Antigravity v2.30.0+ 官方介面更新：
  - 整合 v2.22 至 v2.30 介面修訂，新增 `page_v222_patch.json`、`page_v226_patch.json`、`page_v227_patch.json`、`page_v228_patch.json`、`page_v229_patch.json` 與 `page_v230_patch.json` 繁中修訂字典。
  - 全面清洗並校準為台灣在地用語（zh-TW），涵蓋對話設定、知識庫、MCP 工具、模型面板及自訂代理介面。
  - 強化輸入焦點隔離與程式碼選擇器，確保編輯器、終端機與思考內容不被誤翻譯。
- 提升 macOS Sequoia 相容性與守護穩定度：
  - 主動清除 `com.apple.provenance` 延伸屬性，解決 macOS Sequoia 檔案屬性鎖定阻礙置換之問題。
  - 加固 `localization_engine.js` 本機 asar 提取與封裝機制，相容特殊字元與空白路徑，保持背景離線可用。
  - 完善 `--staging` 與測試隔離環境，22 項跨平台自動化測試全數通過。

## 3.3.1 — 2026-10-14

- 修復 macOS 守護服務置換檔案時造成 `app.asar` 遺失的資料損毀問題：
  - 徹底移除 `safeReplaceFile` 中的 `fs.unlinkSync(dst)` 與 `/bin/cp -f` 強制刪除邏輯，改採原檔案控制項 `openSync('r+')` 與 `ftruncateSync` 原地寫入回退，防範 macOS TCC 與 App Management 阻攔新檔建立時目標檔案遭刪除。
  - 同步將原地寫入安全防護機制引入 `localization_engine.js`，消除引擎單獨手動執行時的非預期中斷風險。
  - 備份流程非致命化：應用程式目錄備份建立失敗時記錄警告並繼續進行主程式繁中化，避免單純備份權限不足阻斷繁中套用。
- 支援雙軌安裝架構與 Apple Silicon 原生相容：
  - `install_macos_autowatcher.sh` 新增 `--user` 與 `--daemon` 旗標，支援一般使用者無 sudo 權限安裝至 `~/Library/LaunchAgents`，遇權限不足時自動降級為使用者守護服務。
  - 自動探測 `/opt/homebrew/bin/node`、系統 PATH 與官方安裝之 Node.js 22.12+，修復 Apple Silicon 機型路徑未命中問題。
  - `uninstall_macos_autowatcher.sh` 支援同步安全卸載 `gui/$UID` LaunchAgent 與 `system` LaunchDaemon。
- 測試套件擴充至 21 項測試，納入版本號雜湊聯動（`recipeHash`）、`safeReplaceFile` 原地寫入回退及權限受限目錄復原驗證。

## 3.3.0 — 2026-10-14

- 吸收上游 `qqxpee/antigravity2-cn` 2.22.0+ 至 `8500f37`：
  - 支援 FastPick 與 QuickPick 複合節點與分割文本節點處理（修復模板轉義脫落問題）。
  - 強化 Lexical 編輯器輸入焦點隔離與程式碼隔離選擇器（防止 Chat、Thinking 及 Markdown 程式碼區塊誤觸翻譯）。
  - 新增 `page_v218_extra.json` 逾 1,450 條字典條目，全數清洗並校準為台灣在地用語（影片、貼上、支援、目前、帳戶、一般設定、進階設定等）。
  - 整合 MCP 市場前端自動探針、動態正規表示式翻譯（規則 Token 預算、工具摘要、訊息分頁等）。
  - 引入開發輔助工具集 `scripts/dev_tool.js`、`scripts/compare_dicts.js` 與 `scripts/mcp_catalog_baseline.json`，簡繁字典鍵值 100% 嚴格對齊。
- 根除 LaunchDaemon 守護程序與本機執行的 `EPERM` 與 `EACCES` 權限問題：
  - 實作 `safeReplaceFile`：在置換檔案遭遇 macOS 限制時自動回退至覆蓋式寫入與清理；置換前主動清除 `com.apple.quarantine` 延伸屬性；建立暫存目錄若受限自動回退至狀態目錄或系統暫存區。
  - 強化狀態目錄與鎖定權限防護：`.watcher-state` 與鎖定目錄以 `0755` 建立並支援既有權限自動補全；以 root 執行時主動將目錄、PID 檔案與 `_CodeSignature` 屬主還原至應用程式父層擁有者。
  - 完善安裝腳本：確保日誌目錄與 `autolocalize.log` 具備適當讀寫權限（`0755`/`0644`），避免診斷日誌遭遮蔽。
- 測試套件擴充至 18 項自動化跨平台測試，涵蓋 FastPick 節點本地化、`safeReplaceFile` 異常回退與 `ensureAccessibleDir` 權限提升驗證。

## 3.2.0 — 2026-09-26

- 整合上游至 `c392638`：終端機、檔案預覽、Diff 與 Shadow DOM 隔離，動態設定摘要、字典補充及官方更新備份。
- macOS 守護改用系統 LaunchDaemon，將 Node、程式與依賴複製到 root 擁有的版本目錄。舊 LaunchAgent 停用後保留。
- 每 5 分鐘巡檢；macOS 另監看應用程式路徑。等待檔案穩定，檢查重建期間是否有官方更新，使用互斥鎖避免重複執行。
- 以引擎、字典與輸出雜湊判斷是否需重套；簽署失敗回報非零狀態並嘗試還原，不再回報成功。
- 鎖定 `@electron/asar` 4.3.0，使用 Node.js 22.12.0 以上。背景執行不連網、不搜尋使用者的 npm 快取。
- 引擎可安全匯入測試；`--staging` 不關閉應用程式、不清除快取、不簽署真實應用程式。手動重套不再從可能過期的備份覆蓋目前版本。
- 新增跨平台回歸測試，涵蓋重複執行、更新競爭、備份、失敗還原、程式碼區域隔離與實際 ASAR 重建。

背景套用完成後，已開啟的視窗仍須重啟才能載入新內容。macOS App 管理權限及 Windows 排程帳號的寫入權限須在目標電腦確認。
