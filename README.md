# Antigravity 台灣繁體中文在地化套件（antigravity2-TW）

> 本專案為 Google Antigravity 2.0 台灣繁體中文（zh-TW）在地化套件。依台灣軟體體例校訂詞庫，具備原子交換、異常復原與純翻譯背景守護。  
> 底層注入架構源自 [qqxpee/antigravity2-cn](https://github.com/qqxpee/antigravity2-cn)，本分支專注於台灣軟體體例校訂、快取清理與跨版本自動自癒守護。

[![Platform](https://img.shields.io/badge/Platform-macOS%20%7C%20Windows-blue.svg)](#-極速安裝指引)
[![Locale](https://img.shields.io/badge/Locale-繁體中文%20(台灣%20zh--TW)-brightgreen.svg)](#-術語對照標準)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Regression tests](https://github.com/atonnyshen/antigravity2-TW/actions/workflows/tests.yml/badge.svg)](https://github.com/atonnyshen/antigravity2-TW/actions/workflows/tests.yml)
[![Upstream](https://img.shields.io/badge/Upstream-qqxpee%2Fantigravity2--cn-lightgrey.svg)](https://github.com/qqxpee/antigravity2-cn)

👉 **[上游簡體中文專案 (Upstream Project)](https://github.com/qqxpee/antigravity2-cn)**

目前套件版本為 **v3.8.3**，支援最新 Google Antigravity **v2.36.0**。本版納入上游新增介面的翻譯與內容隔離修正，以及已在 Windows 實機通過測試的背景守護修復。v2.36.0 的官方 macOS ASAR 已通過隔離重建、語法檢查及原始備份驗證。完整的靜態介面字串掃描基準仍為 v2.35.2；尚未逐一驗證新版所有介面或第三方外掛的顯示結果。

若曾安裝 v3.8.3 Beta，請重新下載正式版的完整原始碼壓縮檔（Source code (zip)），並執行安裝器。由於兩版的套件版本號相同，純翻譯自動更新不會代替這次程式升級。

---

## 📌 術語對照標準

詞庫依據 macOS 與 Visual Studio Code 繁體中文（台灣）介面體例校訂，主要調整對照如下：

| 原版簡中轉譯 | 台灣開發者標準繁體 | 規範說明 |
| :--- | :--- | :--- |
| **命令面板** | **命令選擇區** | 對齊 VS Code 繁體中文介面標準（Command Palette） |
| **代碼倉庫 / Git 倉庫** | **存放庫 / Git 存放庫** | 對齊 VS Code 繁體中文介面標準體例（Repository） |
| **智能體** | **代理** | AI 領域標準專用名詞（Agent） |
| **未配置計劃任務** | **未設定排程任務** | 修正排程與設定語意搭配（Scheduled Tasks） |
| **終端命令** | **終端機指令** | 對齊 macOS 終端機標準用法（Terminal Commands） |
| **本地** | **本機** | Local 對應本機規範 |
| **配置 / 配置文件** | **設定 / 設定檔** | Configuration / Config File 台灣標準體例 |
| **插件** | **外掛程式** | Plugin 標準中文用法 |
| **快捷鍵** | **快速鍵** | Shortcut 標準台灣體例 |
| **保存** | **儲存** | Save 標準台灣體例 |
| **重啓** | **重新啟動** | Restart 繁體標準用法 |
| **訪問策略** | **存取原則** | Access Policy 資訊安全標準體例 |
| **Token 預算超限** | **Token 預算額度已超限** | 語意精準完整 |
| **可復用** | **可重複使用** | 自然中文語序 |
| **暫無會話** | **尚無對話記錄** | 語意明確 |
| **確定** | **好** | 對齊 macOS 對話框確認按鈕體例 |
| **反重力智慧引擎** | **Antigravity** | 保留官方英文品牌標記，避免破壞辨識度 |

---

## ⚙️ 核心機制

1. **同步備份檔案**：偵測官方發布新版本時，自動將全新英文包同步備份為 `app.asar.bak`，避免還原時退回舊版。
2. **更新套用方式**：背景守護先在隔離目錄重建，確認官方檔案未再更新才置換，不主動強制關閉應用程式；手動安裝與背景守護皆會在套用後清理 Electron 瀏覽器／位元組碼快取（`Cache`、`Code Cache`、`GPUCache` 等）以避免新舊版本衝突，不會清除對話紀錄或個人設定。已開啟的視窗須重新啟動後載入。
3. **macOS 簽署驗證**：背景置換後執行本機 ad-hoc 簽署與驗證，失敗時嘗試還原並回傳錯誤。這不等同官方簽章或 Apple 公證。
4. **專注桌面體驗**：全面聚焦 Antigravity 2.0 獨立桌面版 IDE 的完整繁體中文化；停止支援 VS Code 擴充套件以確保運作穩定。
5. **常駐背景守護**：提供 macOS `launchd` 原生守護服務與 Windows 排程工作，官方版本更動時自動於背景重編注入。
6. **遠端版本自動檢測**：背景守護服務每 24 小時定期查詢 GitHub 最新發布版本並記錄於日誌；macOS 同時透過原生通知提醒升級且不彈出終端機視窗。Windows 工作排程每 5 分鐘透過系統內建 `wscript.exe` 啟動 `node.exe`，以隱藏視窗方式執行，完成後即結束。安裝時會先檢查啟動鏈，若缺少啟動器、Node.js 或 Windows Script Host 無法執行，便停止註冊，不會自動退回黑窗模式。

**Windows 背景守護注意事項**：請在目前使用者帳號下安裝守護程序，並將完整套件放在固定的本機磁碟資料夾（支援空白、中文及 `&`，路徑不可含 `%`）。若組織安全政策或防毒軟體阻擋 Windows Script Host，請保留安全設定，改用手動中文化或向管理員確認政策。排程註冊成功不代表每次執行成功；請在工作排程器查看 `AntigravityAutoLocalize` 的最後執行結果，並核對 `autolocalize.log`。舊版排程需以完整新版套件重新安裝背景守護，純翻譯包不會更新排程。

**安裝守護程序即同意自動更新翻譯**：安裝背景守護後，守護程序每 5 分鐘檢查 Antigravity 官方檔案變動，並約每 24 小時查詢本專案發布的純翻譯資料包。新版字典通過 SHA-256 與相容性檢查後自動套用。**本專案不另設更新開關**；若欲停止背景檢查或翻譯更新，直接卸載守護程序即可。僅安裝中文化、未安裝守護程序時，不會啟用任何背景更新排程。程式引擎、守護腳本及安裝程式一律由使用者手動下載安裝升級。

**純翻譯更新範圍**：背景自動更新同步 `dicts/`、`dicts_tw/` 內的介面字典，以及 `rules/` 內的宣告式純資料規則（動態句型樣板、屬性提示、作用域詞表與保護清單，不含任何可執行程式碼）。若遇到原生主程序檔案（例如獨立桌面視窗模組）補丁更新，仍須手動下載安裝完整套件。若新版本未提供獨立純翻譯包，守護程序僅會在日誌記錄，絕不擅自下載安裝完整程式 ZIP。更新完成後，已開啟的 Antigravity 視窗須完全結束並重新啟動以載入新介面。

---

## 📸 介面效果展示

### 1. 歡迎頁與登入新手導引
![歡迎頁與登入新手導引](./showimg/showlogin_tw.png)

### 2. 主編輯器介面與選單
![主編輯器介面與選單](./showimg/showmain_tw.png)

### 3. 詳細參數設定面板
![詳細參數設定面板](./showimg/showmenu_tw.png)

---

## 🚀 極速安裝指南（獨立桌面版 IDE）

本套件僅需電腦安裝 **Node.js 22.12.0 以上**（[點此下載官方安裝包](https://nodejs.org/)，安裝時一路點「下一步」即可；執行期零外部依賴，無須額外執行 `npm ci`）。

### 方法一（首選）：交給 AI 工具協助檢查並安裝（推薦・免記指令）

本套件已內建 AI 安裝引導手冊（[`AI_INSTALL_GUIDE.md`](AI_INSTALL_GUIDE.md)）。交給 AI 後，它會**先唯讀檢查環境與程式安全，再列出 `1～4` 選項（安裝繁中＋守護／僅裝繁中／只看不改／還原英文）讓你決定**，不用一次記憶複雜參數。

不論使用 **Antigravity 對話框**、**Claude Code、Codex、Cursor 或 Gemini CLI**，只要複製下面其中一句貼上即可：

- **還沒下載專案？貼上這句給 AI：**
  ```text
  請幫我把 https://github.com/atonnyshen/antigravity2-TW 下載（或更新）到我的「下載」資料夾，並讀取裡面的 AI_INSTALL_GUIDE.md，先檢查環境與安全性再讓我選擇要執行的項目。
  ```

- **已經打開下載好的資料夾？貼上這句就好：**
  ```text
  請依照 AI_INSTALL_GUIDE.md 先幫我檢查環境與安全性，再讓我選擇要執行的項目。
  ```

---

### 方法二：自己手動點兩下安裝（圖形介面操作）

1. **下載與解壓縮**：
   - 點擊本頁右上角綠色按鈕 **`Code`** → **`Download ZIP`**；需要指定版本時，進入 **Releases** 並下載對應版本的 **`Source code (zip)`**。**不要下載 `antigravity2-TW-translations-v*.zip` 當安裝包**：它只有字典，無法單獨安裝。
   - 將壓縮檔**完整解壓縮**到電腦一般資料夾（Windows 使用者請勿直接在 ZIP 預覽視窗內點兩下檔案）。
2. **完全關閉** Antigravity 應用程式。
3. 進入解壓縮後的資料夾，點兩下對應系統的安裝檔：
   - **macOS 使用者**：點兩下執行 **`點兩下安裝繁體中文.command`**。
   - **Windows 使用者**：點兩下執行 **`點兩下安裝繁體中文.bat`**（若 Antigravity 安裝在 `C:\Program Files\Antigravity`，請對檔案按右鍵選擇「**以系統管理員身分執行**」）。
4. 畫面出現品牌文字選擇時，直接按 Enter（預設保留官方英文 `Antigravity`）。
5. 重新啟動 Antigravity，即可進入繁體中文（台灣）介面。

> **進階使用者／Git 命令列**：
> ```bash
> git clone https://github.com/atonnyshen/antigravity2-TW.git && cd antigravity2-TW
> node localization_engine.js --tw --interactive
> ```

---

## 📊 版本與架構支援說明

Google Antigravity 發展歷程中包含不同產品形態，本專案的支援範疇與邊界說明如下：

| 版本／形態 | 架構類型 | 應用程式路徑／識別名稱 | 繁體中文支援狀態 | 說明與建議 |
| :--- | :--- | :--- | :---: | :--- |
| **Antigravity 2.0 桌面端** | 獨立 Electron 客戶端 | `/Applications/Antigravity.app`<br>`Programs\Antigravity` | **主要支援** | 提供介面翻譯及背景守護；v2.36.0 已通過官方 macOS ASAR 隔離重建驗證，完整靜態詞庫掃描基準為 v2.35.2。 |
| **Antigravity 1.0 桌面端** | 舊版 VS Code Fork 客製 IDE | `/Applications/Antigravity IDE.app`<br>`Programs\Antigravity` | **基礎相容（建議升級）** | 早期 HTML 腳本注入架構。本專案保留相容偵測邏輯，但因 Google 官方已停止維護 1.0 且全線轉移至 2.0，強烈建議使用者升級至 2.0 取得完整繁中體驗。 |
| **VS Code 官方外掛** | VS Code 擴充套件（`google.google-antigravity`） | `~/.vscode/extensions/google.google-antigravity-*` | **已停止支援** | 核心設定與對話側邊欄由本地閉源二進位檔（`agy`）動態透過 iframe 輸出，無法全介面繁中化，且背景連線易受干擾。專案已全面終止支援。 |

---

## 💻 關於擴充套件（Extensions / Plugins）與 VS Code 舊外掛說明

許多使用者詢問「擴充套件是否支援中文化？」以及「為什麼在新版中找不到 VS Code 外掛修改腳本？」，說明如下：

1. **Antigravity 2.0 獨立桌面版的內建外掛管理介面**：
   - 本套件翻譯內建的擴充功能清單、外掛程式市集（Plugins / Marketplace）、側邊面板（Sidecar）與 MCP 工具管理介面，不需另行安裝補丁。外掛程式名稱、指令識別字、程式碼、工具實際輸出內容及第三方外掛自行提供的網頁，原則上保留原文，避免翻譯造成識別或操作錯誤。
2. **早期外部 VS Code 擴充外掛腳本已正式下線退役**：
   - 早期專案曾針對「微軟一般 VS Code 裡安裝的 Antigravity 擴充套件」提供實驗性補丁腳本（`localize_vscode_extension.js`）。
   - 由於 Google 官方已全面將開發重心轉移至 Antigravity 2.0 獨立桌面版，所有新一代功能（如多代理平行協作、終端機沙箱、SSH 遠端連線等）皆僅在獨立桌面版中提供；一般 VS Code 擴充版功能已與獨立版分道揚鑣，且微軟擴充功能市集之保護機制容易引發背景連線異常。
   - 為維持套件精簡與極致穩定度，自 **v3.4.0** 起，上游與本專案已全面移除舊版 `localize_vscode_extension.js` 及其配套還原腳本，全力聚焦深耕獨立桌面端。

---

## 🛡️ 背景自動更新守護（支援 macOS / Windows）

當 Google Antigravity 官方發布更新時，介面資源會被英文版覆蓋。背景守護程序負責維持繁中狀態：

- **官方更新自動重套**：每 5 分鐘自動檢查官方主程式變更，偵測到官方更新時自動重新套用繁體中文。
- **純翻譯背景同步**：約每 24 小時檢查一次遠端相容字典，自動套用最新翻譯，不更動程式引擎功能。
- **異常防護與接續復原**：替換檔案前強制備份原檔並完成寫入落盤（`fsync`）校驗；若遭遇官方更新衝突或置換異常，自動保留復原副本。守護排程會在下一次巡檢時核對正式 ASAR，確認狀態吻合後自動恢復原檔並重套繁中；若權限不足或檔案狀態不明，安全停止並記錄人工核對需求，不損壞檔案。
- **系統原生原子交換（進階機制）**：正式 `app.asar` 採用平台原生原子操作（macOS `renamex_np(RENAME_SWAP)`、Windows `ReplaceFileW`、Linux `renameat2(RENAME_EXCHANGE)`），確保替換過程中不發生部分寫入或檔案損毀。官方 `app.asar.bak` 必須先完成原子寫入與雜湊核對，否則取消正式置換。Mac 交換依賴系統 `/usr/bin/ruby`；Windows 依賴 PowerShell，系統不支援或權限不足時會安全停止，不退回直接覆寫。

### 🍎 macOS 使用者

支援 nodejs.org 官方安裝包（`/usr/local/bin/node`）、Homebrew（`/opt/homebrew/bin/node`）或系統 `PATH` 中的 Node.js 22.12+，並依應用程式目錄權限自動選擇系統級 `LaunchDaemon`（`/Library/Application Support/Antigravity2TW/runtime.*`）或使用者級 `LaunchAgent`（`~/Library/Application Support/Antigravity2TW/runtime`），不會讓背景服務直接執行下載資料夾中可任意改寫的腳本。

觸發時機包含系統啟動、應用程式檔案變動與每 **5 分鐘**巡檢一次；更新本專案後重新執行安裝器即可更新背景副本。若日誌出現 `EPERM` 或 `Operation not permitted`，請檢查「系統設定 → 隱私權與安全性 → App 管理」授權。

- **啟用背景自動守護**（點兩下或一行指令安裝）：
  先下載正式版的完整套件並解壓縮，再點兩下執行 **`點兩下安裝macOS背景守護.command`**，或在套件資料夾內執行以下指令。
  ```bash
  bash install_macos_autowatcher.sh
  ```
- **卸載背景守護**（停止服務，保留設定與日誌供檢查）：
  *(若已下載本專案，直接點兩下執行 **`點兩下卸載macOS背景守護.command`**)*
  ```bash
  bash uninstall_macos_autowatcher.sh
  ```

在本專案目錄執行卸載指令（系統級 `LaunchDaemon` 則加上 `sudo`）。檢查服務與最近結果（系統級／使用者級）：

```bash
launchctl print system/com.antigravity.autolocalize
tail -n 60 /Library/Logs/Antigravity2TW/autolocalize.log
# 若安裝為使用者級 LaunchAgent：
tail -n 60 ~/Library/Logs/Antigravity2TW/autolocalize.log
```

確認 `last exit code = 0`，並看到「繁中套件已套用並驗證」或「已是目前版本」日誌即代表正常。背景服務每次執行完就會結束，`state = not running` 不代表未註冊。使用一鍵還原腳本時會自動卸載守護；若直接以指令執行 `--huifu`，請先停用守護以免自動重套。

---

### 🪟 Windows 使用者

工作排程支援系統中的 Node.js 22.12+（自動搜尋標準安裝路徑與 `PATH`），每 **5 分鐘**自動巡檢一次，並將紀錄寫入專案資料夾內的 `autolocalize.log`。所有 Windows `.bat` 檔皆採純 ASCII 與 `CRLF` 編碼，執行期零外部依賴，可直接雙擊啟動。

觸發時機為每 **5 分鐘**定時檢查；只有當 Antigravity 官方主程式更新或本套件字典更新時才會重建套用，其餘時間立即略過。**背景排程固定以一般使用者最低權限執行。** 若 Antigravity 安裝在受保護的 `C:\Program Files\Antigravity`，就算以系統管理員身分註冊排程，後續背景重套仍可能因無法寫入而失敗。此時可手動以系統管理員權限重新套用中文化，或使用具備一般使用者寫入權限的官方安裝位置；請勿為此把排程改成高權限執行。

- **啟用背景自動守護**（點兩下或指令註冊排程）：
  *(若已下載本專案，直接點兩下執行 **`點兩下安裝Windows背景守護.bat`** 即可)*
  ```powershell
  node auto_localize_watcher.js --install-windows-task
  ```
- **卸載背景守護**（移除排程工作，停止自動檢查）：
  *(若已下載本專案，直接點兩下執行 **`點兩下卸載Windows背景守護.bat`**)*
  ```powershell
  node auto_localize_watcher.js --uninstall-windows-task
  ```

亦可在專案資料夾內以 PowerShell 執行 `.\install_windows_autowatcher.ps1` 或 `.\uninstall_windows_autowatcher.ps1`。檢查排程狀態與最近執行紀錄：

```powershell
schtasks /query /tn AntigravityAutoLocalize
Get-ScheduledTaskInfo -TaskName AntigravityAutoLocalize
Get-Content .\autolocalize.log -Tail 40 -Encoding UTF8
```

請核對最近執行時間、最後執行結果（正常時為 0）與日誌。排程狀態為「已就緒」只表示排程已註冊且正在等待下次觸發，不代表最近一次執行成功。重新啟動 Windows 後，登入原安裝帳號即可繼續定時巡檢。請勿刪除或搬移排程所指向的完整套件資料夾。

---

## 🔄 一鍵還原官方英文

若需隨時還原至官方原版英文狀態，執行還原腳本時會**自動偵測並卸載背景守護服務**，隨後將 `app.asar` 安全還原為官方原版英文，一鍵乾淨復原，無須手動分步操作：

- **macOS 使用者**：點兩下執行 **`點兩下還原官方英文.command`**。
- **Windows 使用者**：點兩下執行 **`點兩下還原官方英文.bat`**（若安裝於 `Program Files`，請以系統管理員身分執行）。

> **單獨卸載背景守護**：若僅欲保留當前的繁體中文介面，但停止未來的背景排程巡檢與自動更新，可單獨執行 **`點兩下卸載macOS背景守護.command`** 或 **`點兩下卸載Windows背景守護.bat`**。

---

## 🤝 致謝與開源聲明

開發者可執行 `npm ci --ignore-scripts`、`node scripts/compare_dicts.js` 與 `npm test`，檢查詞庫及執行期行為。GitHub Actions 分別在 macOS、Windows 與 Linux 執行回歸測試。v3.8.3 的 Windows 背景守護已另經實機六次定時觸發及重新啟動驗證；這不代表所有 Windows 環境、防毒政策或第三方外掛皆已完成實機測試。

- 本專案採用 [MIT License](./LICENSE) 開源授權。
- 特別感謝 [qqxpee/antigravity2-cn](https://github.com/qqxpee/antigravity2-cn) 原作者的開源貢獻與 ASAR 注入架構設計。
- 本存放庫為個人使用與分享版本，主要維護繁體中文語境字典與自動更新腳本。
- 若使用時發現漏譯或語意不順的詞條，歡迎隨時提交 Issue 或 PR 共同補充！
