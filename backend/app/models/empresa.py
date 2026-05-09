from app.extensions import db
from datetime import datetime

class Empresa(db.Model):
    __tablename__ = 'empresas'
    __table_args__ = {'schema': 'empresas'}
    
    empresa_id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(255), nullable=False)
    ruc = db.Column(db.String(20), unique=True, nullable=False)
    razon_social = db.Column(db.String(255))
    tipo_empresa = db.Column(db.String(50))
    pais = db.Column(db.String(100), default='Ecuador')
    ciudad = db.Column(db.String(100))
    direccion = db.Column(db.Text)
    telefono = db.Column(db.String(20))
    email_contacto = db.Column(db.String(100))
    sitio_web = db.Column(db.String(255))
    fecha_constitucion = db.Column(db.Date)
    numero_empleados = db.Column(db.Integer)
    capital_social = db.Column(db.Numeric(15, 2))
    activo = db.Column(db.Boolean, default=True)
    riesgo_crediticio = db.Column(db.String(20))
    calificacion_crediticia = db.Column(db.String(10))
    observaciones = db.Column(db.Text)
    creado_en = db.Column(db.DateTime, default=datetime.now)
    actualizado_en = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)
