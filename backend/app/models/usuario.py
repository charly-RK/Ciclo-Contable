from datetime import datetime
from app.extensions import db


class RolUsuario(db.Model):
    __tablename__ = 'roles'
    __table_args__ = {'schema': 'seguridad'}
    
    rol_id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(50), unique=True, nullable=False)
    descripcion = db.Column(db.Text, nullable=True)
    permisos = db.Column(db.JSON, nullable=True)  # JSONB para permisos
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.now)
    actualizado_en = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)


class UsuarioApp(db.Model):
    __tablename__ = 'usuarios'
    __table_args__ = {'schema': 'seguridad'}
    
    usuario_id = db.Column(db.Integer, primary_key=True)
    cedula = db.Column(db.String(20), unique=True, nullable=True)
    nombre = db.Column(db.String(100), nullable=False)
    apellido = db.Column(db.String(100), nullable=False)
    telefono = db.Column(db.String(20))
    email = db.Column(db.String(100), unique=True, nullable=False)
    contrasena_hash = db.Column(db.Text, nullable=False)
    rol_id = db.Column(db.Integer, db.ForeignKey('seguridad.roles.rol_id'), nullable=False)
    foto_perfil = db.Column(db.String(255), nullable=True)
    activo = db.Column(db.Boolean, default=True)
    ultimo_acceso = db.Column(db.DateTime, nullable=True)
    intentos_fallidos = db.Column(db.Integer, default=0)
    bloqueado_hasta = db.Column(db.DateTime, nullable=True)
    creado_en = db.Column(db.DateTime, default=datetime.now)
    actualizado_en = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)
    
    # Campos para recuperación de contraseña
    token_recuperacion = db.Column(db.String(100), nullable=True)
    token_recuperacion_expira = db.Column(db.DateTime, nullable=True)
    
    # Relaciones
    rol = db.relationship('RolUsuario')
    sesiones = db.relationship('Sesion', back_populates='usuario', cascade='all, delete-orphan')
