# Aincrad 074 Studio · v0.2.0 Atlas

從網站根目錄執行 `python -m http.server 8090 --bind 127.0.0.1`。用支援 WebGL 2 的瀏覽器開啟 [場景](http://127.0.0.1:8090/atlas/) 或 [模型庫](http://127.0.0.1:8090/atlas/?asset=amber-key)。Atlas 需要 HTTP。發佈 GitHub Pages 時選 Studio 倉庫的根目錄。
詳見 [換圖規格](atlas/MAPS.md) 與 [來源](atlas/CREDITS.md)。舊 library.html 與 kamdet/ 為經典版，保留原本功能。下面為歷史版本文件。

---

# Aincrad 074 Studio — v0.1.0 Alpha

獨立的非官方原創場景開發與展示工作室，由 @waqas86812 維護，起源於 SAO 100 Floors 第 074 層的程式化建模試作。它不是百層遊戲本體，也不宣稱官方授權或已整合。

## 快速啟動
解壓縮至獨立資料夾，使用 Chrome/Edge 開啟 `index.html`。也可用 Python 3.11 在根目錄執行 `python -m http.server 8090`，瀏覽 `http://localhost:8090/`。純靜態 HTML/CSS/JS，不需安裝 npm、外部 CDN、伺服器端 API 或帳號。瀏覽器需支援 WebGL 2 才能顯示 3D；生成與下載不依賴 WebGL。

## 功能
- `library.html`：保留原本的 10 種原創場景 GLB、9 種碰撞代理。可旋轉、縮放、檢視代理、下載模型及清單。為保留原離線使用方式，模型資料亦嵌入此 HTML，GLB 檔另供直接下載。
- `generator.html`：民居、拱門、橋、樓梯、牆，三種材質配色，依構件提供尺寸滑桿與固定種子。此為新的輕量 JavaScript 生成器，不是原 Blender 腳本的逐項移植。
- 即時幾何預覽；可下載 GLB 2.0 視覺模型、碰撞 GLB、資產與碰撞 JSON、可重載的參數 JSON。
- `examples/` 兩份範例 JSON 可在生成器載入。
- `devlog.html`：開發日誌及限制。

## 目錄
```
index.html            首頁
library.html          既有模型檢視器
generator.html        新的參數式工作台
devlog.html           開發日誌
style.css             共用版面
js/geometry.js        幾何與 GLB 匯出（無 DOM 依賴）
js/preview.js         WebGL 2 軌道相機預覽
js/generator.js       參數介面、JSON、下載
assets/models/        既有視覺 GLB
assets/collision/     既有碰撞 GLB
assets/manifest.json  既有資產清單
examples/             設定範例
source/               原資產包的 Blender 腳本及檢視器原始碼
tests/                生成器測試
.nojekyll             GitHub Pages 原樣部署
```

原資產包的 `.blend` 原始檔及原驗證記錄不重複打包；請保留先前完整 Asset Kit。`source/` 的舊驗證腳本預期原始 Asset Kit 的 `models/`、`collision/` 與 `manifest.json` 同層配置；重新建模請在獨立資料夾依 `source/ORIGINAL_KIT.md` 操作，勿直接覆蓋展示資產。

## 技術與限制
- Y-Up / 1 unit = 1 m；尺寸顯示為完整視覺模型包圍盒，包含屋簷、踏階等伸出部件，可能大於輸入的屋身或通道尺寸。
- 種子控制材質色與部分牆體差異；同版本相同參數生成相同 GLB。
- GLB 使用按材料分組的三角網格、法線及基礎 PBR 材質值；沒有貼圖、正式 Meshopt 壓縮、LOD、遊戲光照與角色控制器。石牆的細微接縫及拱頂為近似形狀，屋頂不含可攀爬碰撞。碰撞 JSON 為世界本地坐標（公尺），center/size 完整尺寸不是半尺寸。
- 3 MB 僅為目前資產體積參考。未確認日後上游規範，也未完成 Gold 或正式遊戲資產審核。
- 目前為單一構件編輯器；地形、樹木參數生成、多物件場景編輯器尚未實作。
- 不蒐集參數或個資；GitHub Pages 自身服務依 GitHub 政策運作。
- 本版測試結果見 `VALIDATION.md`。真實瀏覽器操作尚待使用者驗收。

## 未來貢獻
建議新功能以獨立 branch 開發，維持 `geometry.js` 的純幾何接口與 `aincrad-studio.config.v1` 參數格式。增加構件時需同步欄位規格、生成函式、測試與日誌；不直接改動 SAO 100 Floors upstream。
公開與授權前請閱讀 `LICENSES.md`；本站不替維護者宣告已審校或授權。
