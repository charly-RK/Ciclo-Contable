from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from app.extensions import db
from app.models import ResultadoFraude, CargaFinanciera, Empresa, Notificacion


@jwt_required()
def listar_alertas():
    """Lista todas las alertas de fraude (resultados con es_fraude=True o probabilidad alta)"""
    try:
        resultados = (
            ResultadoFraude.query
            .join(CargaFinanciera, ResultadoFraude.carga_id == CargaFinanciera.carga_id)
            .join(Empresa, CargaFinanciera.empresa_id == Empresa.empresa_id)
            .filter(ResultadoFraude.probabilidad_fraude >= 0.5)
            .order_by(ResultadoFraude.analizado_en.desc())
            .all()
        )

        alertas = []
        for r in resultados:
            carga = CargaFinanciera.query.get(r.carga_id)
            empresa = Empresa.query.get(carga.empresa_id) if carga and carga.empresa_id else None
            prob = float(r.probabilidad_fraude)

            if prob >= 0.8:
                severity = 'critical'
            elif prob >= 0.65:
                severity = 'high'
            elif prob >= 0.5:
                severity = 'medium'
            else:
                severity = 'low'

            estado_alerta = getattr(r, 'estado_alerta', 'abierta') or 'abierta'

            alertas.append({
                'resultado_id': r.resultado_id,
                'carga_id': r.carga_id,
                'empresa': empresa.nombre if empresa else 'Desconocida',
                'empresa_id': carga.empresa_id if carga else None,
                'nombre_archivo': carga.nombre_archivo if carga else 'Desconocido',
                'probabilidad_fraude': prob,
                'es_fraude': r.es_fraude,
                'severity': severity,
                'estado_alerta': estado_alerta,
                'analizado_en': r.analizado_en.isoformat(),
                'liquidez_corriente': float(r.liquidez_corriente) if r.liquidez_corriente else None,
                'nivel_endeudamiento': float(r.nivel_endeudamiento) if r.nivel_endeudamiento else None,
            })

        return {'alertas': alertas, 'total': len(alertas)}, 200

    except Exception as e:
        import logging
        logging.error(f'Error al listar alertas: {e}')
        return {'error': 'No se pudieron obtener las alertas del sistema.'}, 500


@jwt_required()
def actualizar_estado_alerta(resultado_id):
    """Cambia el estado de una alerta: abierta → investigando → resuelta"""
    try:
        from flask import request
        data = request.get_json()
        nuevo_estado = data.get('estado_alerta')

        if nuevo_estado not in ('abierta', 'investigando', 'resuelta'):
            return {'error': 'Estado no valido. Use: abierta, investigando, resuelta'}, 400

        resultado = ResultadoFraude.query.get(resultado_id)
        if not resultado:
            return {'error': 'Alerta no encontrada'}, 404

        resultado.estado_alerta = nuevo_estado
        db.session.commit()

        return {'message': f'Estado actualizado a {nuevo_estado}', 'resultado_id': resultado_id}, 200

    except Exception as e:
        db.session.rollback()
        import logging
        logging.error(f'Error al actualizar estado alerta: {e}')
        return {'error': 'No se pudo actualizar el estado de la alerta.'}, 500


@jwt_required()
def dashboard_stats():
    """Endpoint de estadisticas reales para el Dashboard"""
    try:
        total_empresas = Empresa.query.count()
        total_cargas = CargaFinanciera.query.filter_by(estado='completed').count()

        todos_resultados = ResultadoFraude.query.all()
        total_fraude = sum(1 for r in todos_resultados if r.es_fraude)
        total_no_fraude = sum(1 for r in todos_resultados if not r.es_fraude)
        total_sin_analizar = total_cargas - len(todos_resultados)

        # Desglose por nivel de riesgo
        riesgo_alto = sum(1 for r in todos_resultados if float(r.probabilidad_fraude) >= 0.7)
        riesgo_medio = sum(1 for r in todos_resultados if 0.3 <= float(r.probabilidad_fraude) < 0.7)
        riesgo_bajo = sum(1 for r in todos_resultados if float(r.probabilidad_fraude) < 0.3)

        alertas_activas = ResultadoFraude.query.filter(
            ResultadoFraude.probabilidad_fraude >= 0.6
        ).count()

        # Ultimos 5 analisis con nombre de empresa
        recientes = (
            ResultadoFraude.query
            .order_by(ResultadoFraude.analizado_en.desc())
            .limit(8)
            .all()
        )

        analisis_recientes = []
        for r in recientes:
            carga = CargaFinanciera.query.get(r.carga_id)
            empresa = Empresa.query.get(carga.empresa_id) if carga and carga.empresa_id else None
            analisis_recientes.append({
                'resultado_id': r.resultado_id,
                'carga_id': r.carga_id,
                'empresa': empresa.nombre if empresa else 'Desconocida',
                'probabilidad_fraude': float(r.probabilidad_fraude),
                'es_fraude': r.es_fraude,
                'analizado_en': r.analizado_en.isoformat(),
            })

        # Top empresas de mayor riesgo
        top_riesgo = (
            db.session.query(
                Empresa.nombre,
                db.func.max(ResultadoFraude.probabilidad_fraude).label('max_prob'),
                db.func.count(ResultadoFraude.resultado_id).label('total_analisis')
            )
            .join(CargaFinanciera, Empresa.empresa_id == CargaFinanciera.empresa_id)
            .join(ResultadoFraude, CargaFinanciera.carga_id == ResultadoFraude.carga_id)
            .group_by(Empresa.empresa_id, Empresa.nombre)
            .order_by(db.desc('max_prob'))
            .limit(5)
            .all()
        )

        top_riesgo_list = [
            {
                'empresa': row[0],
                'max_probabilidad': float(row[1]),
                'total_analisis': row[2]
            }
            for row in top_riesgo
        ]

        return {
            'resumen': {
                'total_empresas': total_empresas,
                'total_analisis': len(todos_resultados),
                'total_cargas_completadas': total_cargas,
                'alertas_activas': alertas_activas,
                'fraude': total_fraude,
                'no_fraude': total_no_fraude,
                'sin_analizar': max(total_sin_analizar, 0),
                'riesgo_alto': riesgo_alto,
                'riesgo_medio': riesgo_medio,
                'riesgo_bajo': riesgo_bajo,
            },
            'analisis_recientes': analisis_recientes,
            'top_riesgo': top_riesgo_list,
        }, 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        return {'error': str(e)}, 500
