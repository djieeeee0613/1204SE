# SPA 重構與 Bug 修復紀錄

## 一、MPA → SPA 重構

| 問題（原 MPA） | 修正方式 |
|---|---|
| 三頁各自寫死 Header（藍 / 綠 / 灰），導覽文字不一致（產品展示 / 回商品首頁 / 產品前台…） | 只留一份 `index.html` 當 App Shell：統一 Header、導覽列、User Panel |
| 換頁整頁重載，篩選條件與詢價暫存清單遺失 | `js/router.js` 用 History API（`pushState` / `popstate`）只抽換 `<main id="app">`；篩選條件存在記憶體、暫存清單存 localStorage |
| 每頁重複載入共用程式、重複畫 User Panel | 共用程式集中在 `js/common.js`，登入 / 登出只重畫 User Panel 與目前頁面，不重新整理 |
| 直接打 `/inquiry`、`/admin` 或重新整理會 404 | 後端 `main.py` 對 SPA 路由回傳 `index.html`；舊網址 `/inquiry.html`、`/admin.html` 301 轉址 |
| 後台任何人都能進 | `/admin` 需以 admin 角色（jack / merry）登入才顯示 |

## 二、Bug 修復

### Bug #1：登入永遠失敗（422 Unprocessable Entity）

- **重現**：右上角輸入 jack / aero123 → 按登入 → DevTools Console 出現 422 錯誤，畫面沒反應。
- **原因**：`common.js` 送出 `{ account, password }`，後端 `LoginRequest` 要的是 `username`。
- **修正**：改送 `{ username, password }`，失敗時在畫面顯示錯誤訊息，不再丟出未處理的例外。
- **驗證**：jack 登入成功、錯誤密碼顯示「帳號或密碼錯誤」。

### Bug #2：已下架商品仍能被詢價

- **重現**：後台把 P101 設為下架 → 直接開 `/inquiry?product=P101` 或用 API 送 P101 的詢價單 → 仍然建立成功。
- **原因**：`inquiry_service.create_inquiry` 只檢查商品存在，沒檢查 `is_active`；且直接相信前端送來的 `estimated_total`。
- **修正**：後端拒絕已下架商品（回 400「已下架，無法詢價」），並以資料庫單價重算 `單價 × 數量 + 150 運費`；前端試算一律轉成 `Number` 計算，避免字串串接。
- **驗證**：下架商品不出現在前台與詢價選單；P102 × 3 = NT$ 4,650、P101 × 20 = NT$ 17,950，前後端一致。

### 其他順手修正

- 所有從資料庫來的文字輸出前先跳脫（`escapeHtml`），避免使用者輸入的內容被當成 HTML 執行。
- 詢價單狀態只接受「待處理 / 報價中 / 已回覆 / 已結案」。
- `database/init_db.py` 移除寫死的本機資料庫密碼，改讀 `.env`。

## 三、驗收結果（本機 PostgreSQL 實測）

- [x] SPA 導覽切換不重載、風格一致，上一頁仍保留篩選與暫存清單
- [x] 下架商品不再出現於前台與詢價選單（Bug #2）
- [x] 詢價試算金額正確，無字串串接（Bug #1 / 金額重算）
- [x] `/api/health` 回傳 `postgresql`
- [x] 後台（jack）修改定價與回覆，重新整理後仍在
- [x] Repo 不含 `.env` 與資料庫密鑰
