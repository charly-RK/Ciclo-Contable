from app.extensions import db
from datetime import datetime


class CargaFinanciera(db.Model):
    __tablename__ = 'cargas'
    __table_args__ = {'schema': 'financiero'}
    
    carga_id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('seguridad.usuarios.usuario_id'), nullable=False)
    empresa_id = db.Column(db.Integer, db.ForeignKey('empresas.empresas.empresa_id'), nullable=True)
    periodo_id = db.Column(db.Integer, db.ForeignKey('financiero.periodos_fiscales.periodo_id'), nullable=True)
    
    # Información del archivo
    nombre_archivo = db.Column(db.String(255), nullable=False)
    nombre_archivo_sistema = db.Column(db.String(255), nullable=False)
    ruta_archivo = db.Column(db.Text, nullable=False)
    tamano_archivo = db.Column(db.BigInteger, nullable=False)  # En bytes
    tipo_archivo = db.Column(db.String(100))  # MIME type
    extension_archivo = db.Column(db.String(10))
    
    # Estado y progreso
    estado = db.Column(db.String(50), default='pending')  # pending, processing, completed, error
    progreso = db.Column(db.Integer, default=0)  # 0-100
    
    # Metadatos de procesamiento
    hojas_detectadas = db.Column(db.JSON)  # Lista de nombres de hojas
    filas_procesadas = db.Column(db.Integer)
    errores = db.Column(db.JSON)  # Lista de errores
    
    # Timestamps
    fecha_carga = db.Column(db.DateTime, default=datetime.now)
    fecha_procesamiento = db.Column(db.DateTime)
    
    # Relaciones
    usuario = db.relationship('UsuarioApp', backref='cargas')
    estado_situacion = db.relationship('EstadoSituacion', back_populates='carga', cascade='all, delete-orphan')
    estado_resultados = db.relationship('EstadoResultados', back_populates='carga', cascade='all, delete-orphan')
    resultado_fraude = db.relationship('ResultadoFraude', back_populates='carga', cascade='all, delete-orphan')
    empresa = db.relationship('Empresa', backref='cargas')
    periodo = db.relationship('PeriodoFiscal', back_populates='cargas')
    
    @classmethod
    def archivo_existente(cls, usuario_id, nombre_archivo):
        """Verifica si un archivo ya existe para este usuario"""
        try:
            usuario_id = int(usuario_id)
        except (ValueError, TypeError):
            pass
        return cls.query.filter_by(
            usuario_id=usuario_id,
            nombre_archivo=nombre_archivo
        ).first() is not None
    
    @classmethod
    def obtener_archivos_usuario(cls, usuario_id, limite=50):
        """Obtiene los archivos mas recientes de un usuario"""
        try:
            usuario_id = int(usuario_id)
        except (ValueError, TypeError):
            pass
        return cls.query.filter_by(usuario_id=usuario_id)\
            .order_by(cls.fecha_carga.desc())\
            .limit(limite)\
            .all()
    
    @classmethod
    def obtener_por_estado(cls, usuario_id, estado):
        """Obtiene archivos por estado"""
        try:
            usuario_id = int(usuario_id)
        except (ValueError, TypeError):
            pass
        return cls.query.filter_by(usuario_id=usuario_id, estado=estado).all()
    
    def to_dict(self):
        """Convierte el objeto a diccionario"""
        return {
            'carga_id': self.carga_id,
            'nombre_archivo': self.nombre_archivo,
            'tamano_archivo': self.tamano_archivo,
            'tipo_archivo': self.tipo_archivo,
            'estado': self.estado,
            'progreso': self.progreso,
            'hojas_detectadas': self.hojas_detectadas,
            'filas_procesadas': self.filas_procesadas,
            'errores': self.errores,
            'empresa_id': self.empresa_id,
            'fecha_carga': self.fecha_carga.isoformat() if self.fecha_carga else None,
            'fecha_procesamiento': self.fecha_procesamiento.isoformat() if self.fecha_procesamiento else None
        }

