# Aero 產品展示平台（Week13 SPA 完成版）

Jack（產品展示）與 Merry（客戶詢價）合併後的單一平台：共用 App Shell 的 SPA 前端 + FastAPI 後端 + PostgreSQL（Neon）。

## 技術架構

| 層 | 技術 | 位置 |
|---|---|---|
| 前端 | 原生 HTML / CSS / JavaScript，SPA（History API 路由），無 Build Step | `frontend/` |
| 後端 | Python FastAPI，Router → Service → Repository 分層 | `backend/app/` |
| 資料庫 | PostgreSQL / Neon（未設定時自動用記憶體暫存模式） | `database/` |
| 部署 | Vercel（根目錄 `index.py` 匯出 FastAPI `app`，零設定） | 專案根目錄 |

前端路由：`/` 產品展示、`/inquiry` 客戶詢價、`/admin` 後台管理（僅 jack / merry）。

## 本機啟動（Windows PowerShell）

```powershell
cd $HOME\Downloads\Week13-Aero-SPA
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd backend
uvicorn app.main:app --reload --port 8000
```

開啟 http://127.0.0.1:8000/ 。第二次之後只要執行 `Activate.ps1`、`cd backend`、`uvicorn ...` 三行。

> 若 PowerShell 擋住 `Activate.ps1`，先執行：`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

預設帳號：`jack` / `aero123`、`merry` / `aero123`（admin）、`guest` / `guest123`（customer）

## 接上 Neon 雲端資料庫

1. 到 Neon 建立專案，複製 `postgresql://...?sslmode=require` 連線字串。
2. 編輯專案根目錄的 `.env`：`DATABASE_URL=剛剛複製的字串`（`.env` 已在 `.gitignore`，不會被推上 GitHub）。
3. 重啟 uvicorn，啟動時會自動執行 `database/schema.sql`、`seed.sql` 建表與灌資料。
4. 開 http://127.0.0.1:8000/api/health ，確認 `"database_mode": "postgresql"`。

## 部署到 Vercel

1. 推到 GitHub（確認 `.env` 沒有被加入：`git status` 不應出現 `.env`）。
2. Vercel → Add New Project → Import 這個 Repo，Framework Preset 選 FastAPI，其他保持預設。
3. Settings → Environment Variables 新增 `DATABASE_URL`（Neon 連線字串）→ Deploy。
4. 開 `https://你的專案.vercel.app/api/health` 確認回傳 `postgresql`，再依驗收清單實測。

## API

| Method | Endpoint | 說明 |
|---|---|---|
| GET | `/api/products` | 查詢商品（`active_only`、`category`、`keyword`） |
| PATCH | `/api/products/{id}` | 調整定價、上下架 |
| GET | `/api/inquiries` | 詢價單清單 |
| POST | `/api/inquiries` | 送出詢價單（後端驗證上架狀態並重算金額） |
| PATCH | `/api/inquiries/{id}` | 更新狀態與業務回覆 |
| POST | `/api/auth/login` | 登入 |
| GET | `/api/health` | 檢查資料庫模式 |

SPA 重構與 Bug 修復細節見 `CHANGELOG.md`。
