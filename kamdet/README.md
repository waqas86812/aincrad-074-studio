# KAMDET | Floor 074 – 可行走城鎮 Demo v0.1

這是 **獨立非官方探索切片**，從既有 Floor 074 原創 GLB Asset Kit 直接整合，沒有使用官方動畫、遊戲拆包模型、付費貼圖或音樂。實際 WebGL 2 3D 幾何，不是全景圖，也不只是轉動單一模型的 Viewer。完整樓層直徑仍為原設計暫定 2.7 km，本次只做約 112 × 143 m 的縮小可探索區域。保留 @roblox01011 的先驅 Floor 074 設定署名，@waqas86812 為本次開發者，AI 協作製作；人工審閱及正式授權仍由維護者決定。

## 最快使用
1. 將 ZIP **全部解壓縮**，用 Chrome 或 Edge 雙擊 `kamdet/index.html`。
2. 點「進入卡姆戴特」。WASD / 方向鍵，Shift 奔跑，滑鼠拖曳視角。點擊畫面可選擇鎖定滑鼠，Esc 解鎖。R 或「回城」返回南城門。手機可用螢幕上的方向鍵與觸控拖曳。
3. 地圖顯示玩家朝向與六個地標。進入地標範圍會增加已探索數量；可任意偏離主路。日光／暮色可切換。
4. 無 CDN、無 npm、無外部網路請求。此啟動方式使用本地 `assets.js`，10 個經檢查位元完全相同的 GLB 被嵌入其中，避免 `file://` 的 fetch/CORS 限制。若瀏覽器限制本機檔案，於上層資料夾啟動 `python -m http.server 8000`，再開啟 `http://localhost:8000/kamdet/`。

## 建議放在哪裡
- **現有獨立 Aincrad 074 Studio**：將完整 `kamdet/` 資料夾放在 Studio 網站根目錄，也就是和 `index.html`、`library.html`、`generator.html` 同一層；由根首頁連結至 `kamdet/index.html`。另附的 Studio v0.1.1 完整更新版已接好首頁入口。
- **GitHub Pages**：先在本地確認可玩，再將 Studio 網站目錄完整放進自己的 Pages repo（請不要把 ZIP 本身當網站）。如果已選 main / root 作為 Pages 來源，部署後可直接從首頁開啟。網站不需要 GitHub Actions 打包。確認來源及授權後再公開；此交付沒有上傳、發 PR 或公開發布。
- **正式 SAO 100 Floors**：後續把本 demo 的世界配置改造成上游 `docs/demos/floor-074/` 的入口，並接入上游共用光影、玩家物理與其它系統；不可將本獨立引擎當作已通過上游整合。先維持 #740 v0.1 文件 PR 與本 Demo 分離。上游須另行驗證瀏覽器、WebGL 錯誤、資產路徑及效能，並由維護者確認授權和人工審閱。

## 目前場景
南門 → 城鎮石板街／旅舍 → 廣場路標與市集 → 木橋渡溪 → 藍花林地 → 石砌迷宮走廊。包含原創城門、旅舍、路標、老樹、石牆、階梯、木橋、石塊、藍花、迷宮十類真正的 GLB 資產。額外用程式建立地形、天空、路面與三座市集攤位。
基於資產 manifest 的旋轉碰撞盒；玩家可穿越開口、沿階梯升高、進入旅舍與走上木橋。遠處丘陵是背景，不能離開 Demo 邊界。尚無 NPC、戰鬥、任務主線、多人、跨層存檔或正式迷宮 Boss。

## 檔案
- `index.html`：第一人稱 HUD、觸控及入口
- `world.js`：區域、GLB 實例、路線、碰撞、地標
- `game.js`：WebGL 畫面、相機、光影、移動碰撞
- `assets.js`：未修改的原創 GLB 與原始碰撞資料，內嵌於 JS
- `tests/smoke.cjs`：Node 模擬 DOM/WebGL 的邏輯與資產檢查（`node tests/smoke.cjs`）
- `tests/validation.txt`：最新邏輯驗證結果，不是實機瀏覽器記錄。

## 驗證狀態
- 10 個 GLB 與原 kit 的 bytes 逐一比對，全部一致。
- Node 實際執行載入、場景建構及碰撞邏輯，測試鍵盤前進、石門通路、旅舍門口和後牆、木橋階梯／橋面、林地與迷宮，以及河岸邊界。
- 使用 Mesa OpenGL ES 3.2 實際編譯及連結 WebGL 2 相容的主渲染／陰影 GLSL，並用相同網格、材質、相機與 shader 實際繪製南城門、廣場與藍花林地；三張預覽皆 GL error 0。預覽是這個引擎實際幾何渲染，不含瀏覽器 HUD。
- **尚未完成真實 Chrome/Edge 實機測試**：測試機 Chromium 執行檔缺少，瀏覽器服務不允許本機 file URL。實際瀏覽器操作、手機、FPS、正式 GitHub Pages 部署仍需驗證；請以本機實測為準，不能宣稱通過上游所有驗收。
