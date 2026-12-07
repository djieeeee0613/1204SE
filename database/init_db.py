import os
from pathlib import Path
from dotenv import load_dotenv
import psycopg

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
ADMIN_URL = os.getenv("LOCAL_ADMIN_DATABASE_URL", "").strip()


def main():
    if not ADMIN_URL:
        print("[INFO] 使用 Neon 時不需要執行此腳本；本機 PostgreSQL 請在 .env 設定 LOCAL_ADMIN_DATABASE_URL。")
        return
    conn = psycopg.connect(ADMIN_URL, autocommit=True)
    with conn.cursor() as cur:
        cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", ("aero_platform",))
        if not cur.fetchone():
            cur.execute("CREATE DATABASE aero_platform")
            print("[OK] Created database aero_platform")
        else:
            print("[OK] Database aero_platform already exists")
    conn.close()


if __name__ == "__main__":
    main()
