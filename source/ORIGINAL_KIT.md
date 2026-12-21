# Floor 074 — 原創環境資產技術樣板 v0.1-art-test

此包為原創場景構件與技術試作，不是已完成的第 74 層、官方遊戲／動畫地圖復刻或可遊玩的 Demo。原始碼程式化生成實際網格、材質及近似碰撞代理；未使用官方模型、貼圖、角色、音訊或截圖。展示縮景不是正式樓層配置。本次不更動原倉庫或已送出的 PR #740。

## 檢視（Windows）

1. 解壓縮整個 ZIP 到獨立工作資料夾，不要放入 Git 倉庫。
2. 雙擊 `viewer.html`，以 Chrome 或 Edge 開啟。此頁將本包的 GLB 二進位嵌在 HTML 內，無外部網路請求。左側選擇模型、按住滑鼠拖曳旋轉、滾輪縮放、按「顯示碰撞代理」檢視橘色碰撞箱；草叢為無阻擋資產。若瀏覽器無 WebGL 2 或頁面不能開啟，使用 Blender。
3. `scene-overview.jpg` 與 `cottage-detail.jpg` 是 Blender 從本套實際幾何渲染出的畫面，不是生成式概念圖片。
4. 進一步檢查：用 Blender 4.3+ 開啟 `frontier-kit.blend`，其中包含展示場景、相機及原始模型集合（在 Outliner 中「ASSET_LIBRARY」初始隱藏，展開可找各模型）。也可以直接新建場景 → File → Import → glTF 2.0 (.glb/.gltf)，匯入 models 中任一 GLB。
5. 獨立碰撞資料：同名 proxy GLB 在 collision/，manifest.json 列出所有盒形碰撞體的位置、尺寸、用途及模型 SHA-256。

## 交付模型（X 寬、Y 高、Z 深；glTF Y-Up、1 單位 = 1 m）

| 模型 | 檔案 | X × Y × Z (m) | 三角面數 | KB (1024B) | 盒形碰撞數 |
|---|---|---:|---:|---:|---:|
| 陶瓦石砌旅舍樣板 | `stone-cottage.glb` | 8.88 × 6.50 × 7.33 | 48,952 | 2,792 | 13 |
| 石造拱門與矮城牆 | `courtyard-gate.glb` | 11.92 × 6.00 × 1.56 | 9,604 | 548 | 5 |
| 石階與平台 | `stone-stair.glb` | 3.64 × 1.81 × 4.42 | 1,628 | 97 | 28 |
| 木橋與石橋台 | `timber-bridge.glb` | 3.75 × 1.50 × 9.56 | 4,544 | 267 | 9 |
| 風向紀念雕塑 | `wayfinder-monument.glb` | 2.86 × 4.44 × 2.86 | 1,928 | 96 | 2 |
| 原創老林闊葉樹 | `old-wood-tree.glb` | 9.85 × 8.37 × 8.47 | 5,192 | 357 | 1 |
| 自然岩石與苔蘚 | `mossy-boulders.glb` | 3.25 × 1.44 × 1.83 | 1,920 | 150 | 2 |
| 藍紫色野花草叢 | `blueflower-clump.glb` | 1.33 × 0.59 × 1.37 | 1,208 | 74 | 0 |
| 深色石造迷宮通道模組 | `labyrinth-corridor.glb` | 5.18 × 4.32 × 6.80 | 9,144 | 519 | 5 |
| 乾砌石牆模組 | `dry-stone-wall.glb` | 4.00 × 1.21 × 0.54 | 1,728 | 101 | 1 |

共 10 個視覺 GLB、9 個碰撞代理 GLB、66 個碰撞箱。所有視覺及碰撞 GLB 皆小於 3,000,000 bytes。

構件特色：
- 民居的門洞不是畫上去的；可從開口看見室內，實際有地板、牆、屋瓦、窗框、煙囪與樑。碰撞代理不橫跨中央門洞。
- 拱門採楔形石塊拼合，保留中央通道；橋面是真實木板、扶欄及兩端踏階；石階逐級建模。
- 老林樹包含不規則根部、分支及多層樹冠；花朵和岩石皆是 3D 幾何，非交叉 billboard 圖片。
- 迷宮模組採深色石材拱口與雙側牆，保留前後通道與敞開式頂部，供組合原創內部走廊。

## 可編輯、可再生成

- `frontier-kit.blend`：可直接修改材質、幾何及擺設。
- `source/build_kit.py`：完整 Blender Python 建模腳本，內含尺寸、材質色、固定亂數種子與批量輸出；可由你調整屋身長寬、瓦片、柱、道路、樹型等。每組模型的物件依材質合批，便於減少 draw call；現階段沒有 LOD 與正式壓縮。
- 如已安裝 Blender 且命令可用，在解壓根目錄執行：`blender -b -t 8 --python source/build_kit.py -- regenerated`。Windows 若 blender 未加入 PATH，改用 Blender 完整安裝執行檔路徑。重新生成會另輸出至 regenerated/。
- `source/verify_kit.py` 等驗證腳本：檢查模型／代理 GLB，並可從 GLB 重新生成 viewer；用法 `python source/verify_kit.py regenerated`（需 NumPy）。`blender -b --python source/reimport.py -- regenerated` 可重做 Blender 回讀驗證。
- viewer-template.html 是本套模型的專用離線檢視器，不是遊戲引擎，也不應被加入共用模組。

## 與遊戲整合的界線

依專案原始快照的技術規格，正式資產應採 GLB、Y-Up、公尺尺度；每個模型需登記來源、授權與適用範圍，並遵循 Meshopt / 貼圖壓縮政策及模型體積限制。本包只是待審的試作，尚未執行 gltf-transform/Meshopt；雖模型小於 3 MB，但仍**不能當成已符合正式壓縮、LOD 或 Gold 的上架資產**。使用固定植物種類前核對共用資產索引，避免重複。資產若需正式進庫，先確認本層專屬路徑及登記程序、作者審核、共享資產相容性及維護者要求。大型原始 .blend 或展示圖應保留在你的製作工作區，非必要不得直接 commit。

碰撞盒是設計代理，GLB 本身不會自動具有物理行為。在 Three.js/Rapier 中應以 manifest.colliders 內的 center_gltf_m / size_gltf_m 解讀（箱體 half-extents = size/2），跟隨資產父節點的位移、旋轉與比例，同時保護本層存檔與輸入。不可將整棟房子用一個 AABB 封死。碰撞需要另測角色膠囊、樓梯、橋面、門洞、相機遮擋與高處跌落；未進行這些實機測試。花叢不阻擋通行。屋頂目前不作可攀爬面。箱體是近似，不等於逐三角面精準碰撞。

### 驗證
- 10 個視覺 GLB 及 9 個碰撞代理 GLB：GLB v2 結構、材質、頂點與索引、三角面、尺寸、碰撞盒邊界、檔案大小均通過靜態驗證。
- 19 個 GLB 全部回讀 Blender 4.3.2 成功；渲染兩個視角並確認可辨認模型結構。
- 離線 viewer 的 JS GLB 解析及控件通過模擬 DOM/WebGL 測試；實際瀏覽器啟動因本環境沒有真正 Chromium 執行檔而未成功。因此未宣稱 WebGL 已實機驗證，請以 Chrome/Edge 實際開啟檢查；Blender 可作可靠替代。
- 不含真實角色、物理整合、地形路網、LOD、光照材質貼圖、正式壓縮、真人審閱與 FPS 驗收。現階段為偏低多邊形／風格化技術樣板。電影級半寫實質感需要後續 PBR 紋理、法線、光影與幾何細化。
- AI 協作：true；human_reviewed: false。正式提交前由貢獻者確認授權與審閱狀態（建議遵循專案資產 CC BY-SA 4.0、程式碼 MIT；本包不替你宣告已同意或已審校）。
