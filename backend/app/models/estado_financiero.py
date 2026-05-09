from app.extensions import db


class EstadoSituacion(db.Model):
    __tablename__ = 'estado_situacion'
    __table_args__ = {'schema': 'financiero'}
    
    id = db.Column(db.Integer, primary_key=True)
    carga_id = db.Column(db.Integer, db.ForeignKey('financiero.cargas.carga_id'), nullable=False)
    codigo = db.Column(db.String(50))
    cuenta = db.Column(db.String(255))
    rubro_economico = db.Column(db.Float)
    
    # Relaciones
    carga = db.relationship('CargaFinanciera', back_populates='estado_situacion')


class EstadoResultados(db.Model):
    __tablename__ = 'estado_resultados'
    __table_args__ = {'schema': 'financiero'}
    
    id = db.Column(db.Integer, primary_key=True)
    carga_id = db.Column(db.Integer, db.ForeignKey('financiero.cargas.carga_id'), nullable=False)
    codigo = db.Column(db.String(50))
    cuenta = db.Column(db.String(255))
    rubro_economico = db.Column(db.Float)
    
    # Relaciones
    carga = db.relationship('CargaFinanciera', back_populates='estado_resultados')
