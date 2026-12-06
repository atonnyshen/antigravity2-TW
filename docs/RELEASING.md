# Antigravity 繁體中文套件維護與發布指南

本文件說明完整套件與純翻譯包的發布方式。版本號以 `package.json` 為準；目前正式版本為 **v3.10.1**，支援 Antigravity **v2.38.0**。維護者須保留既有版本與檢查證據，使用新版本號發布修復，不移動已公開的版本標籤。

## 一、交付內容與安全邊界

每次 GitHub Release 只上傳一個資產：`antigravity2-TW-translations-vX.Y.Z.zip`。內容限於 `dicts/`、`dicts_tw/`、`rules/` 與純資料 manifest。完整程式由 GitHub 自動產生的 **Source code (zip)** 提供，不另上傳完整程式 ZIP 或可執行檔。

純翻譯自動更新只採納通過 SHA-256、格式與引擎版本範圍檢查的資料。涉及執行期、原生選單、安裝器或守護程式的改動，須提醒使用者下載完整套件並重新安裝。不可為了讓舊程式取得新字典而隨意放寬相容範圍。

背景替換前須完成官方原檔備份與落盤驗證。macOS 另須在簽署前同步 `Info.plist` 的 ASAR 完整性雜湊；復原時先核對 ASAR、資訊檔及復原紀錄，再進行交換。遇到官方更新競爭、權限不足或無法確認的狀態，保留副本並停止，不直接覆寫。

## 二、核對來源與合併分支

1. 先讀取工作樹狀態，確認使用者或其他維護者是否有未提交修改；取得 `origin` 與上游最新提交後，再決定採納範圍。
2. 比較上游與本專案的行為差異，使用正常情境與反例測試作為依據。翻譯覆蓋率、內容隔離、效能與異常處理都需要檢查，不能只依新增行數選擇實作。
3. 已有等價實作的分支不重複移植。分支刪除前須確認已合併，或將仍有獨有歷史的舊版本保存為註釋標籤；保留未完成的工作樹內容。
4. 將本次修改整合於 `release/X.Y.Z` 分支。版本、兩份 README、安裝導引、文字規範、更新紀錄與發布說明必須一致。

## 三、測試與官方版本驗證

先執行本機檢查，再確認同一提交的 GitHub Actions 三平台結果：

```bash
node --check localization_engine.js
node --check auto_localize_watcher.js
node scripts/compare_dicts.js
npm test
```

兩份 README 必須逐位元組相同。測試只使用暫存 App、暫存排程資料與明確替代的快取清理函式，不得把本機正式 App 或使用者快取當作測試材料。

升級官方支援版本時，須核對官方安裝映像檔網址、SHA-256 與應用程式版本。`tests.yml` 會在 `release/` 分支的 macOS 執行環境下載並核對映像檔，再於隔離資料夾驗證 ASAR 重建、原始備份與完整性資訊。這項驗證不啟動官方 App；使用替代簽署函式的檢查也不得宣稱已驗證完整 App 簽章。

靜態介面基準須來自實際版本的頁面資源，不可只改寫版本號。可以掃描正在執行的應用程式，或對已核對來源的本機 JavaScript 資源執行：

```bash
node scripts/dev_tool.js scan-ui --bundle /path/to/main.js --version 2.38.0 --update-baseline
```

掃描結果只代表該靜態資源中的字串，不代表所有帳號功能、實際畫面或第三方外掛均已人工驗收。公開基準不可包含個人路徑、權杖或帳號資料。

## 四、建置與建立草稿

以下 `X.Y.Z` 須換成已測試的套件版本。完整套件含執行期改動時，純翻譯包先限定相同引擎版本：

```bash
node scripts/build_translation_pack.js \
  --version X.Y.Z \
  --min-engine X.Y.Z \
  --max-engine X.Y.Z \
  --output dist/antigravity2-TW-translations-vX.Y.Z.zip
```

確認工作樹已提交、版本號尚未使用，且三平台 CI 的提交與即將建立的標籤相同：

```bash
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin vX.Y.Z

gh release create vX.Y.Z \
  --verify-tag \
  --draft \
  --title "antigravity2-TW vX.Y.Z" \
  --notes-file dist/release_notes_vX.Y.Z.md \
  dist/antigravity2-TW-translations-vX.Y.Z.zip
```

已存在的正式標籤不可使用 `-f` 覆寫。若發布後發現程式錯誤，修復後以新的修訂版本發布。

## 五、草稿資產與說明驗證

可手動執行 `release-preflight.yml`，或下載草稿的實際資產後，使用本機驗證器檢查：

```bash
gh api --paginate 'repos/atonnyshen/antigravity2-TW/releases?per_page=100' \
  --jq '.[] | select(.tag_name == "vX.Y.Z")' | \
  node scripts/check_release_assets.js vX.Y.Z \
    --file dist/antigravity2-TW-translations-vX.Y.Z.zip \
    --engine-version X.Y.Z
```

驗證器會拒絕非草稿狀態、版本與標籤不符、多個資產、缺少 SHA-256、下載檔案雜湊不同、ZIP 路徑穿越、可執行程式碼、字典格式錯誤及引擎版本不相容等情形。

另須核對 GitHub 產生的 Source code (zip) 與受測提交逐檔一致，並使用 GitHub Markdown 算繪確認 README、安裝導引及發布說明的連結、表格與粗體可正常顯示。發布說明應寫明具體修正、驗證範圍與升級方式，不將模擬測試描述為實機驗收。

## 六、發布與收尾

完成上述驗證並取得發布授權後，公開草稿：

```bash
gh release edit vX.Y.Z --draft=false --prerelease=false --latest
```

再以唯讀查詢確認 `draft=false`、`prerelease=false`、最新版本指向正確標籤，且只有一個純翻譯資產。將受測提交快轉合併至 `main`，確認遠端與本機一致後，清理已整合的暫存分支。歷史正式版本保留，較舊的測試版本不得誤設為 Latest。

## 七、必須停止發布的情況

- 三平台回歸測試失敗，或標籤與受測提交不同。
- 資產數量、內容、SHA-256 或版本範圍未通過驗證。
- 說明文件仍把純翻譯包當成完整安裝器，或把尚未執行的驗證寫成已通過。
- Markdown 算繪破損，或公開檔案含私人路徑、憑證、除錯記錄與維護者專用指引。
- 分支仍有未確認的獨有修改，或工作樹有來源不明的變更。
