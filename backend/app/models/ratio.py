from app.extensions import db
from datetime import datetime

class RatioFinanciero(db.Model):
    __tablename__ = 'ratios_financieros'
    __table_args__ = {'schema': 'analisis'}

    ratio_id = db.Column(db.Integer, primary_key=True)
    carga_id = db.Column(db.Integer, db.ForeignKey('financiero.cargas.carga_id'), nullable=False)
    nombre_ratio = db.Column(db.String(100), nullable=False)
    valor = db.Column(db.Numeric(10, 4), nullable=False)
    interpretacion = db.Column(db.Text)
    calculado_en = db.Column(db.DateTime, default=datetime.now)

    # Relaciones
    carga = db.relationship('CargaFinanciera', backref=db.backref('ratios', cascade='all, delete-orphan'))
