from datetime import datetime
from app.extensions import db


class Notificacion(db.Model):
    __tablename__ = 'notificaciones'
    __table_args__ = {'schema': 'seguridad'}
    
    notificacion_id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('seguridad.usuarios.usuario_id', ondelete='CASCADE'), nullable=False)
    tipo_notificacion = db.Column(db.String(50))
    categoria = db.Column(db.String(50))
    prioridad = db.Column(db.String(20), default='Normal')
    titulo = db.Column(db.String(255))
    mensaje = db.Column(db.Text, nullable=False)
    relacionado_tipo = db.Column(db.String(50))
    relacionado_id = db.Column(db.Integer)
    leido = db.Column(db.Boolean, default=False)
    fecha_lectura = db.Column(db.DateTime)
    accion_requerida = db.Column(db.Boolean, default=False)
    accion_url = db.Column(db.String(255))
    enviado_email = db.Column(db.Boolean, default=False)
    fecha_envio_email = db.Column(db.DateTime)
    creado_en = db.Column(db.DateTime, default=datetime.now)
    expira_en = db.Column(db.DateTime)
    
    # Relaciones
    usuario = db.relationship('UsuarioApp')

