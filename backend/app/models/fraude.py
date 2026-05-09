from app.extensions import db


class ResultadoFraude(db.Model):
    __tablename__ = 'resultados_fraude'
    __table_args__ = {'schema': 'machine_learning'}
    
    resultado_id = db.Column(db.Integer, primary_key=True)
    carga_id = db.Column(db.Integer, db.ForeignKey('financiero.cargas.carga_id'), nullable=False)
    analizado_por = db.Column(db.Integer, db.ForeignKey('seguridad.usuarios.usuario_id'), nullable=False)
    es_fraude = db.Column(db.Boolean)
    probabilidad_fraude = db.Column(db.Numeric(5, 4))
    analizado_en = db.Column(db.DateTime, default=db.func.current_timestamp())
    resultado_texto = db.Column(db.String(50))
    
    # Indicadores financieros
    liquidez_corriente = db.Column(db.Numeric(10, 4))
    margen_neto = db.Column(db.Numeric(10, 4))
    nivel_endeudamiento = db.Column(db.Numeric(10, 4))
    prueba_acida = db.Column(db.Numeric(10, 4))

    # Relacion inversa necesaria para el cascade de CargaFinanciera
    carga = db.relationship('CargaFinanciera', back_populates='resultado_fraude')
