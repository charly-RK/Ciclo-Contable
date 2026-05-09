from app.extensions import db
from datetime import datetime

class PeriodoFiscal(db.Model):
    __tablename__ = 'periodos_fiscales'
    __table_args__ = (
        db.UniqueConstraint('empresa_id', 'tipo_periodo', 'año', 'mes', 'trimestre', name='uq_periodo_empresa'),
        {'schema': 'financiero'}
    )
    
    periodo_id = db.Column(db.Integer, primary_key=True)
    empresa_id = db.Column(db.Integer, db.ForeignKey('empresas.empresas.empresa_id', ondelete='CASCADE'), nullable=False)
    tipo_periodo = db.Column(db.String(20), nullable=False)  # 'Mensual', 'Trimestral', 'Anual'
    año = db.Column(db.Integer, nullable=False)
    mes = db.Column(db.Integer)
    trimestre = db.Column(db.Integer)
    fecha_inicio = db.Column(db.Date, nullable=False)
    fecha_fin = db.Column(db.Date, nullable=False)
    cerrado = db.Column(db.Boolean, default=False)
    fecha_cierre = db.Column(db.DateTime)
    cerrado_por = db.Column(db.Integer, db.ForeignKey('seguridad.usuarios.usuario_id'))
    observaciones = db.Column(db.Text)
    creado_en = db.Column(db.DateTime, default=datetime.now)

    # Relaciones
    empresa = db.relationship('Empresa', backref=db.backref('periodos', cascade='all, delete-orphan'))
    cargas = db.relationship('CargaFinanciera', back_populates='periodo')
