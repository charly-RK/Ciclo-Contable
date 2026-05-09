# run.py
from config import Config
from app import create_app, db
from sqlalchemy import text

app = create_app(Config)

if __name__ == '__main__':
    # En modo desarrollo crea las tablas si faltan
    with app.app_context():
        # Antes de crear tablas, debemos asegurar que los "esquemas" existen en PostgreSQL
        schemas = set(table.schema for table in db.metadata.tables.values() if table.schema)
        with db.engine.connect() as conn:
            for schema in schemas:
                conn.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{schema}";'))
            conn.commit()
            
        db.create_all()
    app.run(host='0.0.0.0', debug=True)
