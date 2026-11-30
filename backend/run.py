from pathlib import Path
from config import Config
from app import create_app, db
from sqlalchemy import text

app = create_app(Config)

def auto_migrate():
    """Verifica si el esquema y tablas existen; de no existir, aplica BaseDatos/schema.sql."""
    try:
        root_dir = Path(__file__).resolve().parent.parent
        schema_path = root_dir / "BaseDatos" / "schema.sql"
        with db.engine.connect() as conn:
            check_result = conn.execute(text("SELECT to_regclass('seguridad.usuarios') AS tbl;")).scalar()
            if not check_result:
                if schema_path.exists():
                    print("[auto_migrate] Base de datos vacia. Aplicando BaseDatos/schema.sql...")
                    with open(schema_path, "r", encoding="utf-8") as f:
                        conn.execute(text(f.read()))
                    conn.commit()
                    print("[auto_migrate] Esquemas, tablas y datos semilla iniciales cargados con exito.")
                else:
                    print(f"[auto_migrate] Aviso: No se encontro {schema_path}")
            else:
                print("[auto_migrate] Base de datos con tablas inicializadas.")
    except Exception as e:
        print(f"[auto_migrate] Aviso en verificacion de migracion: {e}")

if __name__ == '__main__':
    with app.app_context():
        # Asegurar creacion de esquemas antes de inicializar ORM
        schemas = set(table.schema for table in db.metadata.tables.values() if table.schema)
        with db.engine.connect() as conn:
            for schema in schemas:
                conn.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{schema}";'))
            conn.commit()
            
        auto_migrate()
        db.create_all()
        
    app.run(host='0.0.0.0', debug=True)
