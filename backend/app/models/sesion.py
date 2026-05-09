from datetime import datetime
from app.extensions import db


class Sesion(db.Model):
    __tablename__ = 'sesiones'
    __table_args__ = {'schema': 'seguridad'}
    
    sesion_id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('seguridad.usuarios.usuario_id', ondelete='CASCADE'), nullable=False)
    token_sesion = db.Column(db.String(500), unique=True, nullable=False)  # Aumentado de 255 a 500 para JWT
    ip_address = db.Column(db.String(45), nullable=True)
    user_agent = db.Column(db.Text, nullable=True)
    dispositivo = db.Column(db.String(100), nullable=True)
    ubicacion = db.Column(db.String(255), nullable=True)
    inicio_sesion = db.Column(db.DateTime, default=datetime.now)
    ultima_actividad = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)
    fin_sesion = db.Column(db.DateTime, nullable=True)
    activa = db.Column(db.Boolean, default=True)
    
    # Relaciones
    usuario = db.relationship('UsuarioApp', back_populates='sesiones')
