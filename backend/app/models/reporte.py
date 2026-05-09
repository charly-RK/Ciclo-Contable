from app.extensions import db
from datetime import datetime

class Reporte(db.Model):
    __tablename__ = 'reportes'
    __table_args__ = {'schema': 'analisis'}

    reporte_id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('seguridad.usuarios.usuario_id'), nullable=False)
    empresa_id = db.Column(db.Integer, db.ForeignKey('empresas.empresas.empresa_id'), nullable=False)
    tipo_reporte = db.Column(db.String(50), nullable=False) # 'Ejecutivo', 'Detallado', 'Fraude'
    formato = db.Column(db.String(10), default='PDF')
    ruta_archivo = db.Column(db.Text) # Si se guarda en disco
    parametros = db.Column(db.JSON) # Filtros usados
    generado_en = db.Column(db.DateTime, default=datetime.now)

    # Relaciones
    usuario = db.relationship('UsuarioApp', backref='reportes')
    empresa = db.relationship('Empresa', backref='reportes')
