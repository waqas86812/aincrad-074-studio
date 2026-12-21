# v0.1.0 — 測試紀錄

## 已完成
- Node.js 生成及 GLB 結構測試：20 個情境（五種構件，各預設、最小、最大、混合尺寸）。
- 驗證頂點、法線、索引、包圍盒、體積、固定種子輸出一致性、門洞與拱門中央通行位置未被代理箱封住。
- 使用 trimesh 獨立回讀預設 5 個視覺 GLB 及 5 個碰撞 GLB，全部成功。
- 模擬 DOM/WebGL 測試：生成器種類切換、滑桿更新、碰撞代理、視角、四種下載與設定載入。
- 既有模型資產庫的模擬 DOM/WebGL 測試：10 個嵌入 GLB 均可解析，模型選擇及碰撞切換可執行。
- 靜態檔案與引用路徑檢查（包括既有模型下載）。

## 未完成
本環境 Chromium 可以啟動，但管理政策阻擋 file:// 與 localhost 網頁（ERR_BLOCKED_BY_ADMINISTRATOR）。因此沒有真實畫面、真實 WebGL 渲染、瀏覽器下載與手機實機驗收。模擬測試不能取代這些檢查。請依 START_HERE.md 本機驗收後再發布。
未測試遊戲引擎物理、GLB 正式 Meshopt/LOD、GPU 效能、上游 CI 或授權。GLB 結構檢查不是 Khronos 官方完整 glTF validator。

## Node 測試
如有 Node.js 22，可從根目錄執行：
```
node tests/geometry.test.js
node tests/ui-mock.test.js
node source/test_viewer_mock.js library.html
```

本次 geometry 測試輸出：
```
cottage  default  10682 tris   650600 bytes 16 boxes PASS
cottage  min       3578 tris   222864 bytes 8 boxes PASS
cottage  max      39506 tris  2380072 bytes 24 boxes PASS
cottage  mixed    12662 tris   769432 bytes 16 boxes PASS
gate     default   1164 tris    74748 bytes 19 boxes PASS
gate     min        324 tris    23604 bytes 11 boxes PASS
gate     max       2604 tris   161144 bytes 29 boxes PASS
gate     mixed     1332 tris    84860 bytes 21 boxes PASS
bridge   default    648 tris    45104 bytes 27 boxes PASS
bridge   min        456 tris    31384 bytes 17 boxes PASS
bridge   max        912 tris    60864 bytes 45 boxes PASS
bridge   mixed      720 tris    49432 bytes 31 boxes PASS
stairs   default    228 tris    17672 bytes 10 boxes PASS
stairs   min         84 tris     8304 bytes 4 boxes PASS
stairs   max        396 tris    27604 bytes 17 boxes PASS
stairs   mixed      252 tris    19132 bytes 11 boxes PASS
wall     default    396 tris    27936 bytes 1 boxes PASS
wall     min        108 tris    10636 bytes 1 boxes PASS
wall     max       2604 tris   160432 bytes 1 boxes PASS
wall     mixed     1020 tris    65384 bytes 1 boxes PASS
All 20 geometry/GLB scenarios passed.
```

UI 模擬：
```
PASS: simulated DOM/WebGL; five model selections, live slider, proxy, orbit buttons, four downloads, JSON import. Actual browser not validated.
PASS offline viewer JavaScript mock: all 10 embedded GLBs parsed; selection, toggle, orbit, zoom, reset exercised; draw calls simulated. Real browser WebGL NOT verified.
```
