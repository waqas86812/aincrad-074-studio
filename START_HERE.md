# v0.2.0 Atlas

新地圖與模型庫需要 HTTP。網站根目錄執行 `python -m http.server 8090 --bind 127.0.0.1`，再到 http://127.0.0.1:8090/atlas/ 。若拿到的是更新壓縮檔，請先看包外層的 START_HERE.md，切勿直接覆蓋既有倉庫。下方是過往版本資料。

---

# v0.1.1 新增 Kamdet 探索入口

先雙擊根目錄 index.html，再點「進入 Kamdet 3D Demo」。詳見 kamdet/README.md。

# 開始使用與發布（Windows）

## 1. 本機試玩
將整個 ZIP 解壓縮到：
`C:\SAO-Development\aincrad-074-studio\`

確認該資料夾直接包含 `index.html`、`library.html`、`generator.html`、`js\`、`assets\`，而非再包一層同名目錄。
不要放進 `C:\SAO-Development\sao-100-floors\`（那是第 74 層的正式開發工作區）。

用 Chrome 或 Edge 開啟 `index.html`，檢查資產庫、生成工作台。若檔案模式有問題，開 PowerShell：

```powershell
cd C:\SAO-Development\aincrad-074-studio
python -m http.server 8090
```

瀏覽 http://localhost:8090/ 。按 Ctrl+C 可關閉本機伺服器。

測試生成工作台：
- 選民居，屋身寬度改為 10 m、窗數改 4、屋頂坡度調整。
- 旋轉與縮放，開啟碰撞代理，下載模型 GLB、碰撞 GLB 及 JSON。
- 下載設定，改其他參數後，再載入設定 JSON，確認參數恢復。
- 切換其餘四個生成器；資產庫亦逐項檢查。
- 如有 Blender，File → Import → glTF 2.0，開啟匯出的 GLB，確認真實幾何。
- 授權與公開範圍經你確認後再發布。參考 LICENSES.md。

## 2. 建立獨立的 GitHub Repository
到 https://github.com/new
- Owner: waqas86812
- Repository name: aincrad-074-studio
- Public
- 不要勾選 Add a README、.gitignore 或 license（避免與本機的首次提交衝突；授權待你選定後再加）。
- 建立 Repository。

## 3. 用已安裝的 Git 上傳（只對新 Repository 執行）
打開 PowerShell，逐行執行：

```powershell
cd C:\SAO-Development\aincrad-074-studio
git init -b main
git status --short
git add .
git diff --cached --stat
git commit -m "feat: launch Aincrad 074 Studio v0.1.0"
git remote add origin https://github.com/waqas86812/aincrad-074-studio.git
git remote -v
git push -u origin main
```

`git remote -v` 必須指向 `waqas86812/aincrad-074-studio.git`，而非原 SAO 專案。如有錯誤先停下檢查，不要 force push。

## 4. GitHub Pages
在新 Repository 選 Settings → Pages。
Build and deployment:
- Source: Deploy from a branch
- Branch: main
- Folder: / (root)
- Save

GitHub Pages 顯示已部署後，點 Visit site。預計網址：
https://waqas86812.github.io/aincrad-074-studio/
（未部署前不保證可開啟。）

個別頁面：
- library.html：既有資產
- generator.html：生成工作台
- devlog.html：版本日誌

所有內部路徑為相對路徑，不需要修改網址或 API key。
官方參考：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 5. 日後更新
以此資料夾作為長期工作區。修改後先在本機測試，再 `git status`、`git diff`、`git add <指定檔案>`、`git commit -m "..."`、`git push`。Pages 依設定重新部署。
不要將整個 ZIP、原始 SAO Repository 或大型 .blend 檔上傳至此站。

## 6. 與 SAO 100 Floors 整合
需要某個模型時，從生成器下載 GLB 與碰撞 JSON；在獨立工具內產出後，另外依上游樓層資產規則、授權、壓縮、登錄、測試及 PR 流程提交到遊戲。此工作室不會自動修改任何 SAO 檔案、PR #740 或其他層主的資料。

## 故障排除
- 黑畫面：確認 Chrome/Edge 已開啟圖形加速、支援 WebGL 2；試本機 HTTP 模式。若 GPU 無法預覽，生成工作台仍可匯出 GLB 到 Blender 檢查。
- Pages 404：確認 main、/(root)、index.html 及部署紀錄；不要把檔案放在額外包裝資料夾中。
- 下載失敗：確認瀏覽器允許本網站下載，逐個按下載鈕。
- 手機建議先用螢幕較大的裝置；實際行動裝置效能尚未驗收。
