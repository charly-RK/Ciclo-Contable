from flask import Blueprint, jsonify, request
from app.models import CargaFinanciera, EstadoResultados, EstadoSituacion
from app.controllers.finanzas_controller import (
    obtener_datos_financieros,
    analisis_vertical,
    analisis_horizontal,
    calcular_indicadores,
    analizar_fraude_por_carga,
    obtener_datos_detallados_carga,
    analisis_vertical_mejorado,
    analisis_horizontal_mejorado
)

finanzas_bp = Blueprint('finanzas', __name__)

# Ruta para obtener datos de una carga
@finanzas_bp.route('/carga/<int:carga_id>/datos', methods=['GET'])
def obtener_datos_carga(carga_id):
    estado_resultados = EstadoResultados.query.filter_by(carga_id=carga_id).all()
    estado_situacion = EstadoSituacion.query.filter_by(carga_id=carga_id).all()

    def serialize(fila):
        return {
            'codigo': fila.codigo,
            'cuenta': fila.cuenta,
            'rubro_economico': fila.rubro_economico
        }

    return jsonify({
        'estado_resultados': [serialize(r) for r in estado_resultados],
        'estado_situacion': [serialize(s) for s in estado_situacion]
    })


# Rutas de estadísticas y análisis
estadisticas_bp = Blueprint('estadisticas', __name__)

@estadisticas_bp.route('/estadisticas/indicadores/<int:carga_id>')
def ruta_indicadores(carga_id):
    es_dict, er_dict = obtener_datos_financieros(carga_id)
    indicadores = calcular_indicadores(es_dict, er_dict)
    return jsonify(indicadores)

@estadisticas_bp.route('/estadisticas/vertical/<int:carga_id>')
def ruta_vertical(carga_id):
    es_dict, er_dict = obtener_datos_financieros(carga_id)
    vertical_balance, vertical_resultados = analisis_vertical(es_dict, er_dict)
    return jsonify({
        'vertical_balance': vertical_balance,
        'vertical_resultados': vertical_resultados
    })

@estadisticas_bp.route('/estadisticas/horizontal', methods=['GET'])
def ruta_horizontal():
    actual_id = request.args.get('actual')
    anterior_id = request.args.get('anterior')

    if not actual_id or not anterior_id:
        return jsonify({'error': 'Se requieren los parámetros actual y anterior'}), 400

    carga_actual = CargaFinanciera.query.filter_by(carga_id=actual_id).first()
    carga_anterior = CargaFinanciera.query.filter_by(carga_id=anterior_id).first()

    if not carga_actual or not carga_anterior:
        return jsonify({'error': 'Uno o ambos periodos no existen'}), 404

    if carga_actual.empresa_id != carga_anterior.empresa_id:
        return jsonify({'error': 'Los periodos deben ser de la misma empresa'}), 400

    if carga_actual.fecha_carga.date() == carga_anterior.fecha_carga.date():
        return jsonify({'error': 'Los periodos deben tener fechas de carga diferentes'}), 400

    es_actual, er_actual = obtener_datos_financieros(carga_actual.carga_id)
    es_anterior, er_anterior = obtener_datos_financieros(carga_anterior.carga_id)

    horizontal_balance, horizontal_resultados = analisis_horizontal(es_actual, es_anterior, er_actual, er_anterior)

    return jsonify({
        'horizontal_balance': horizontal_balance,
        'horizontal_resultados': horizontal_resultados
    })

@estadisticas_bp.route('/api/finanzas/comparar/<int:empresa_id>', methods=['GET'])
def comparar_periodos(empresa_id):
    periodo1_id = request.args.get('periodo1')
    periodo2_id = request.args.get('periodo2')

    if not periodo1_id or not periodo2_id:
        return jsonify({'error': 'Se requieren los parámetros periodo1 y periodo2'}), 400

    carga1 = CargaFinanciera.query.filter_by(carga_id=periodo1_id, empresa_id=empresa_id).first()
    carga2 = CargaFinanciera.query.filter_by(carga_id=periodo2_id, empresa_id=empresa_id).first()

    if not carga1 or not carga2:
        return jsonify({'error': 'Uno o ambos períodos no existen para esta empresa'}), 404

    nombre_base_1 = "_".join(carga1.nombre_archivo.split("_")[1:])
    nombre_base_2 = "_".join(carga2.nombre_archivo.split("_")[1:])

    if nombre_base_1 != nombre_base_2:
        return jsonify({'error': 'Los archivos base no coinciden, deben ser del mismo origen'}), 400

    if carga1.fecha_carga.date() == carga2.fecha_carga.date():
        return jsonify({'error': 'Las fechas de carga deben ser distintas para comparar períodos'}), 400

    if carga1.fecha_carga > carga2.fecha_carga:
        actual, anterior = carga1, carga2
    else:
        actual, anterior = carga2, carga1

    es_actual, er_actual = obtener_datos_financieros(actual.carga_id)
    es_anterior, er_anterior = obtener_datos_financieros(anterior.carga_id)

    horizontal_balance, horizontal_resultados = analisis_horizontal(
        es_actual, es_anterior,
        er_actual, er_anterior
    )

    return jsonify({
        'empresa_id': empresa_id,
        'archivo_base': nombre_base_1,
        'periodo_actual': actual.fecha_carga.strftime('%Y-%m-%d'),
        'periodo_anterior': anterior.fecha_carga.strftime('%Y-%m-%d'),
        'analisis_horizontal_balance': horizontal_balance,
        'analisis_horizontal_resultados': horizontal_resultados
    }), 200


@estadisticas_bp.route("/analizar_fraude/<int:carga_id>", methods=["GET"])
def analizar_fraude(carga_id):
    resultado = analizar_fraude_por_carga(carga_id)
    return resultado


@estadisticas_bp.route('/cargas')
def listar_cargas():
    cargas = CargaFinanciera.query.all()
    return jsonify([{"id": c.carga_id, "archivo": c.nombre_archivo} for c in cargas])


# ============================================================================
# NUEVAS RUTAS: Vista Detallada y Análisis Mejorados
# ============================================================================

@finanzas_bp.route('/finanzas/detalle/<int:carga_id>', methods=['GET'])
def ruta_obtener_datos_detallados(carga_id):
    """Obtener datos detallados de una carga (todas las cuentas contables)"""
    result, status_code = obtener_datos_detallados_carga(carga_id)
    return jsonify(result), status_code


@finanzas_bp.route('/finanzas/analisis-vertical/<int:carga_id>', methods=['GET'])
def ruta_analisis_vertical_mejorado(carga_id):
    """Análisis vertical mejorado de estados financieros"""
    result, status_code = analisis_vertical_mejorado(carga_id)
    return jsonify(result), status_code


@finanzas_bp.route('/finanzas/analisis-horizontal/<int:empresa_id>', methods=['GET'])
def ruta_analisis_horizontal_mejorado(empresa_id):
    """Análisis horizontal mejorado comparando períodos"""
    result, status_code = analisis_horizontal_mejorado(empresa_id)
    return jsonify(result), status_code
