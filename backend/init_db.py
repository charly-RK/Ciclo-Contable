import os
import sys
from pathlib import Path
from sqlalchemy import create_engine, text
from config import Config

def init_database():
    """
    Standalone database migration and schema setup script.
    Applies BaseDatos/schema.sql to PostgreSQL target database.
    """
    print("[init_db] Starting database initialization...")
    
    db_url = Config.SQLALCHEMY_DATABASE_URI
    if not db_url:
        print("[init_db] ERROR: SQLALCHEMY_DATABASE_URI is not configured in environment or config.py.")
        sys.exit(1)

    print(f"[init_db] Connecting to target database...")
    engine = create_engine(db_url)

    # Locate schema.sql
    root_dir = Path(__file__).resolve().parent.parent
    schema_path = root_dir / "BaseDatos" / "schema.sql"

    if not schema_path.exists():
        print(f"[init_db] ERROR: Schema file not found at {schema_path}")
        sys.exit(1)

    print(f"[init_db] Reading DDL from {schema_path}...")
    with open(schema_path, "r", encoding="utf-8") as f:
        sql_content = f.read()

    with engine.connect() as conn:
        print("[init_db] Executing schema DDL and seed data...")
        conn.execute(text(sql_content))
        conn.commit()
        print("[init_db] Database initialization completed successfully.")

if __name__ == '__main__':
    init_database()
