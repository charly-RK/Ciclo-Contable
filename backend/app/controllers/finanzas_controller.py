from app.extensions import db
from app.models import EstadoSituacion, EstadoResultados, ResultadoFraude, CargaFinanciera, Notificacion
import joblib
import numpy as np
import pandas as pd
import os

_BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
modelo_fraude = joblib.load(os.path.join(_BASE_DIR, 'ml_models', 'Modelos_Entrenados', 'xgboost.pkl'))

_FEATURE_ORDER = [
    'Liquidez Corriente',
    'Prueba Acida',
    'Nivel de Endeudamiento',
    'Margen Neto',
    'ROE',
    'Rotacion Activos',
]

_FEATURE_NAMES_MODELO = [
    'liquidez_corriente',
    'prueba_acida',
    'nivel_endeudamiento',
    'margen_neto',
    'roe',
    'rotacion_activos',
]

_FEATURE_CLIPS = {
    'Liquidez Corriente':     (0.0,  900.0),
    'Prueba Acida':           (0.0,  900.0),
    'Nivel de Endeudamiento': (0.0,    1.0),
    'Margen Neto':           (-0.8,    1.0),
    'ROE':                   (-1.0,    2.0),
    'Rotacion Activos':       (0.0,   15.0),
}


def obtener_datos_financieros(carga_id):
    estado_situacion = EstadoSituacion.query.filter_by(carga_id=carga_id).all()
    estado_resultados = EstadoResultados.query.filter_by(carga_id=carga_id).all()
    es_dict = {e.codigo: {'valor': e.rubro_economico, 'nombre': e.cuenta} for e in estado_situacion}
    er_dict = {e.codigo: {'valor': e.rubro_economico, 'nombre': e.cuenta} for e in estado_resultados}
    return es_dict, er_dict


def calcular_indicadores(es_dict, er_dict):
    """
    Calcula los 6 indicadores financieros que espera el modelo de ML.

    Fórmulas:
      - Liquidez Corriente  = Activo Corriente / Pasivo Corriente
      - Prueba Ácida        = (Activo Corriente - Inventarios) / Pasivo Corriente
      - Nivel Endeudamiento = Pasivo Total / Activo Total
      - Margen Neto         = Utilidad (o Pérdida) Neta / Ingresos Totales
      - ROE                 = Utilidad (o Pérdida) Neta / Patrimonio Total
      - Rotación de Activos = Ingresos Totales / Activo Total
    """

    def valor_es(cod):
        return float(es_dict.get(cod, {}).get('valor', 0) or 0)

    def valor_er(cod):
        return float(er_dict.get(cod, {}).get('valor', 0) or 0)

    activo_corriente = valor_es('1.1')
    pasivo_corriente = valor_es('2.1')
    inventario       = valor_es('1.1.3')
    total_activos    = valor_es('1')
    total_pasivos    = valor_es('2')
    patrimonio       = valor_es('3')
    ventas           = valor_er('4')

    # Búsqueda robusta de Utilidad Neta por nombre
    utilidad_neta = None
    _NOMBRES_UTILIDAD = [
        'utilidad o pérdida', 'utilidad o perdida',
        'utilidad neta', 'ganancia neta',
        'resultado del ejercicio', 'utilidad del ejercicio',
        'pérdida neta', 'perdida neta',
    ]
    for codigo, data in er_dict.items():
        nombre = (data.get('nombre') or '').lower().strip()
        if any(kw in nombre for kw in _NOMBRES_UTILIDAD):
            utilidad_neta = float(data['valor'] or 0)
            break

    if utilidad_neta is None:
        costos_gastos = valor_er('5')
        utilidad_neta = ventas - costos_gastos

    # Liquidez Corriente
    if pasivo_corriente > 0:
        liquidez_corriente = activo_corriente / pasivo_corriente
    else:
        liquidez_corriente = min(activo_corriente, 900.0) if activo_corriente > 0 else None

    # Prueba Ácida
    if pasivo_corriente > 0:
        prueba_acida = (activo_corriente - inventario) / pasivo_corriente
        if liquidez_corriente is not None:
            prueba_acida = min(prueba_acida, liquidez_corriente)
    else:
        prueba_acida = liquidez_corriente

    # Nivel de Endeudamiento
    nivel_endeudamiento = (total_pasivos / total_activos) if total_activos > 0 else None

    # Margen Neto
    margen_neto = (utilidad_neta / ventas) if ventas != 0 else None

    # ROE
    roe = (utilidad_neta / patrimonio) if patrimonio != 0 else None

    # Rotación de Activos
    rotacion_activos = (ventas / total_activos) if total_activos > 0 else None

    return {
        'Liquidez Corriente':     liquidez_corriente,
        'Prueba Acida':           prueba_acida,
        'Nivel de Endeudamiento': nivel_endeudamiento,
        'Margen Neto':            margen_neto,
        'ROE':                    roe,
        'Rotacion Activos':       rotacion_activos,
    }


def predecir_fraude(indicadores):
    valores = []
    for key in _FEATURE_ORDER:
        v = indicadores.get(key)
        v = float(v) if v is not None else 0.0
        lo, hi = _FEATURE_CLIPS[key]
        v = max(lo, min(hi, v))
        valores.append(v)

    X = pd.DataFrame([valores], columns=_FEATURE_NAMES_MODELO)
    prediccion   = modelo_fraude.predict(X)[0]
    probabilidad = modelo_fraude.predict_proba(X)[0][1]

    resultado = "FRAUDE" if prediccion == 1 else "NO FRAUDE"
    return resultado, bool(prediccion == 1), float(probabilidad)


def analizar_fraude_por_carga(carga_id):

    resultado_existente = ResultadoFraude.query.filter_by(carga_id=carga_id).first()
    if resultado_existente:
        return {
            "indicadores": {
                "Liquidez Corriente":     float(resultado_existente.liquidez_corriente or 0),
                "Prueba Acida":           float(resultado_existente.prueba_acida or 0),
                "Nivel de Endeudamiento": float(resultado_existente.nivel_endeudamiento or 0),
                "Margen Neto":            float(resultado_existente.margen_neto or 0),
                "ROE":                    float(resultado_existente.roe or 0) if hasattr(resultado_existente, 'roe') else 0.0,
                "Rotacion Activos":       float(resultado_existente.rotacion_activos or 0) if hasattr(resultado_existente, 'rotacion_activos') else 0.0,
            },
            "resultado_fraude": resultado_existente.resultado_texto,
            "probabilidad": float(resultado_existente.probabilidad_fraude)
        }

    es_dict, er_dict = obtener_datos_financieros(carga_id)
    indicadores = calcular_indicadores(es_dict, er_dict)

    none_keys = [k for k, v in indicadores.items() if v is None]
    if none_keys:
        import warnings
        warnings.warn(f"Indicadores con None para carga {carga_id}: {none_keys}. Se usará 0.0 como fallback.")

    resultado_texto, es_fraude, probabilidad = predecir_fraude(indicadores)

    carga = CargaFinanciera.query.get(carga_id)
    if not carga:
        return {"error": "Carga financiera no encontrada."}

    kwargs_resultado = dict(
        carga_id=carga_id,
        analizado_por=carga.usuario_id,
        es_fraude=es_fraude,
        probabilidad_fraude=probabilidad,
        resultado_texto=resultado_texto,
        liquidez_corriente=indicadores.get('Liquidez Corriente') or 0.0,
        margen_neto=indicadores.get('Margen Neto') or 0.0,
        nivel_endeudamiento=indicadores.get('Nivel de Endeudamiento') or 0.0,
        prueba_acida=indicadores.get('Prueba Acida') or 0.0,
    )

    from sqlalchemy import inspect as sa_inspect
    rf_cols = {c.key for c in sa_inspect(ResultadoFraude).mapper.column_attrs}
    if 'roe' in rf_cols:
        kwargs_resultado['roe'] = indicadores.get('ROE') or 0.0
    if 'rotacion_activos' in rf_cols:
        kwargs_resultado['rotacion_activos'] = indicadores.get('Rotacion Activos') or 0.0

    nuevo_resultado = ResultadoFraude(**kwargs_resultado)
    db.session.add(nuevo_resultado)

    if es_fraude:
        mensaje = f"ALERTA: Se detectó un posible FRAUDE en la carga ID {carga_id}"
        nueva_notificacion = Notificacion(usuario_id=carga.usuario_id, mensaje=mensaje)
        db.session.add(nueva_notificacion)

    db.session.commit()

    return {
        "indicadores": {k: (round(v, 4) if v is not None else None) for k, v in indicadores.items()},
        "resultado_fraude": resultado_texto,
        "probabilidad": round(probabilidad, 4)
    }


# ============================================================================
# Análisis Vertical y Horizontal (básicos)
# ============================================================================

def analisis_vertical(es_dict, er_dict):
    total_activos  = es_dict.get('1', {}).get('valor', 0)
    total_ingresos = er_dict.get('4', {}).get('valor', 0)

    vertical_balance = {
        es_dict[codigo]['nombre']: (dato['valor'] / total_activos) * 100
        if total_activos else None
        for codigo, dato in es_dict.items()
        if '.' not in str(codigo)
    }

    vertical_resultados = {
        er_dict[codigo]['nombre']: (dato['valor'] / total_ingresos) * 100
        if total_ingresos else None
        for codigo, dato in er_dict.items()
        if '.' not in str(codigo)
    }

    return vertical_balance, vertical_resultados


def analisis_horizontal(es_dict1, es_dict2, er_dict1, er_dict2):
    all_codigos = set(es_dict1.keys()).union(es_dict2.keys())
    horizontal_balance = {}
    for codigo in all_codigos:
        valor1 = es_dict1.get(codigo, {}).get('valor', 0)
        valor2 = es_dict2.get(codigo, {}).get('valor', 0)
        nombre = es_dict1.get(codigo, {}).get('nombre') or es_dict2.get(codigo, {}).get('nombre')
        variacion = ((valor1 - valor2) / valor2) * 100 if valor2 != 0 else None
        horizontal_balance[nombre] = variacion

    all_codigos_er = set(er_dict1.keys()).union(er_dict2.keys())
    horizontal_resultados = {}
    for codigo in all_codigos_er:
        valor1 = er_dict1.get(codigo, {}).get('valor', 0)
        valor2 = er_dict2.get(codigo, {}).get('valor', 0)
        nombre = er_dict1.get(codigo, {}).get('nombre') or er_dict2.get(codigo, {}).get('nombre')
        variacion = ((valor1 - valor2) / valor2) * 100 if valor2 != 0 else None
        horizontal_resultados[nombre] = variacion

    return horizontal_balance, horizontal_resultados


# ============================================================================
# FUNCIONES FALTANTES: requeridas por finanzas_routes.py
# ============================================================================

def obtener_datos_detallados_carga(carga_id):
    """
    Retorna todas las cuentas contables de una carga con metadatos:
    categoría (Activo/Pasivo/Patrimonio/Ingresos/Gastos) y nivel de jerarquía.
    """
    try:
        carga = CargaFinanciera.query.get(carga_id)
        if not carga:
            return {'error': 'Carga no encontrada'}, 404

        estado_situacion = EstadoSituacion.query.filter_by(carga_id=carga_id).all()
        estado_resultados = EstadoResultados.query.filter_by(carga_id=carga_id).all()

        def inferir_categoria(codigo):
            if not codigo:
                return 'Desconocido'
            c = str(codigo)
            if c.startswith('1'): return 'Activo'
            if c.startswith('2'): return 'Pasivo'
            if c.startswith('3'): return 'Patrimonio'
            if c.startswith('4'): return 'Ingresos'
            if c.startswith('5'): return 'Gastos'
            if c.startswith('6'): return 'Costos'
            return 'Otros'

        situacion_data = [
            {
                'id': item.id,
                'codigo': item.codigo,
                'cuenta': item.cuenta,
                'rubro_economico': float(item.rubro_economico) if item.rubro_economico else 0,
                'categoria': inferir_categoria(item.codigo),
                'nivel': len(str(item.codigo).split('.')) if item.codigo else 1,
            }
            for item in estado_situacion
        ]

        resultados_data = [
            {
                'id': item.id,
                'codigo': item.codigo,
                'cuenta': item.cuenta,
                'rubro_economico': float(item.rubro_economico) if item.rubro_economico else 0,
                'categoria': inferir_categoria(item.codigo),
                'nivel': len(str(item.codigo).split('.')) if item.codigo else 1,
            }
            for item in estado_resultados
        ]

        return {
            'carga_id': carga_id,
            'nombre_archivo': carga.nombre_archivo,
            'fecha_carga': carga.fecha_carga.isoformat(),
            'estado_situacion': situacion_data,
            'estado_resultados': resultados_data,
            'total_cuentas_situacion': len(situacion_data),
            'total_cuentas_resultados': len(resultados_data),
        }, 200

    except Exception as e:
        import logging
        logging.error(f'Error al obtener datos detallados: {e}')
        return {'error': 'No se pudieron obtener los datos detallados del estado financiero.'}, 500


def analisis_vertical_mejorado(carga_id):
    """
    Análisis vertical completo: porcentaje de cada cuenta respecto al total
    de activos (Estado de Situación) e ingresos (Estado de Resultados).
    """
    try:
        carga = CargaFinanciera.query.get(carga_id)
        if not carga:
            return {'error': 'Carga no encontrada'}, 404

        situacion  = EstadoSituacion.query.filter_by(carga_id=carga_id).all()
        resultados = EstadoResultados.query.filter_by(carga_id=carga_id).all()

        # Total activos: cuenta raíz '1'
        cuenta_activos = next((i for i in situacion if str(i.codigo) == '1'), None)
        if cuenta_activos:
            total_activos = float(cuenta_activos.rubro_economico or 0)
        else:
            total_activos = sum(
                float(i.rubro_economico or 0) for i in situacion
                if str(i.codigo).startswith('1') and len(str(i.codigo).split('.')) == 2
            ) or sum(float(i.rubro_economico or 0) for i in situacion if str(i.codigo).startswith('1'))

        # Total ingresos: cuenta raíz '4'
        cuenta_ingresos = next((i for i in resultados if str(i.codigo) == '4'), None)
        if cuenta_ingresos:
            total_ingresos = float(cuenta_ingresos.rubro_economico or 0)
        else:
            total_ingresos = sum(
                float(i.rubro_economico or 0) for i in resultados
                if str(i.codigo).startswith('4') and len(str(i.codigo).split('.')) == 2
            ) or sum(float(i.rubro_economico or 0) for i in resultados if str(i.codigo).startswith('4'))

        def categoria_es(codigo):
            c = str(codigo)
            if c.startswith('1'): return 'Activo'
            if c.startswith('2'): return 'Pasivo'
            if c.startswith('3'): return 'Patrimonio'
            return 'Otros'

        def categoria_er(codigo):
            c = str(codigo)
            if c.startswith('4'): return 'Ingresos'
            if c.startswith('5'): return 'Gastos'
            if c.startswith('6'): return 'Costos'
            return 'Otros'

        situacion_vertical = [
            {
                'codigo': item.codigo,
                'cuenta': item.cuenta,
                'valor': round(float(item.rubro_economico or 0), 2),
                'porcentaje': round(float(item.rubro_economico or 0) / total_activos * 100, 2)
                              if total_activos else 0,
                'categoria': categoria_es(item.codigo),
            }
            for item in situacion
        ]

        resultados_vertical = [
            {
                'codigo': item.codigo,
                'cuenta': item.cuenta,
                'valor': round(float(item.rubro_economico or 0), 2),
                'porcentaje': round(float(item.rubro_economico or 0) / total_ingresos * 100, 2)
                              if total_ingresos else 0,
                'categoria': categoria_er(item.codigo),
            }
            for item in resultados
        ]

        return {
            'carga_id': carga_id,
            'nombre_archivo': carga.nombre_archivo,
            'estado_situacion': {
                'total_activos': round(total_activos, 2),
                'cuentas': situacion_vertical,
            },
            'estado_resultados': {
                'total_ingresos': round(total_ingresos, 2),
                'cuentas': resultados_vertical,
            },
        }, 200

    except Exception as e:
        import logging
        logging.error(f'Error en analisis vertical: {e}')
        return {'error': 'No se pudo generar el análisis vertical.'}, 500


def analisis_horizontal_mejorado(empresa_id):
    """
    Compara las dos cargas más recientes de una empresa y calcula
    variación absoluta y porcentual cuenta por cuenta.
    """
    try:
        cargas = CargaFinanciera.query.filter_by(
            empresa_id=empresa_id,
            estado='completed'
        ).order_by(CargaFinanciera.fecha_carga.desc()).limit(5).all()

        if len(cargas) < 2:
            return {
                'error': 'Se necesitan al menos 2 cargas completadas para el análisis horizontal',
                'cargas_disponibles': len(cargas),
            }, 400

        carga_actual   = cargas[0]
        carga_anterior = cargas[1]

        def cargar_dict(modelo, carga_id):
            return {
                item.cuenta: float(item.rubro_economico or 0)
                for item in modelo.query.filter_by(carga_id=carga_id).all()
            }

        sit_actual    = cargar_dict(EstadoSituacion,  carga_actual.carga_id)
        sit_anterior  = cargar_dict(EstadoSituacion,  carga_anterior.carga_id)
        res_actual    = cargar_dict(EstadoResultados, carga_actual.carga_id)
        res_anterior  = cargar_dict(EstadoResultados, carga_anterior.carga_id)

        def comparar(actual, anterior):
            todas = sorted(set(actual.keys()) | set(anterior.keys()))
            filas = []
            for cuenta in todas:
                v_actual   = actual.get(cuenta, 0)
                v_anterior = anterior.get(cuenta, 0)
                var_abs    = v_actual - v_anterior
                var_pct    = (var_abs / v_anterior * 100) if v_anterior != 0 else None
                filas.append({
                    'cuenta': cuenta,
                    'periodo_actual':    round(v_actual, 2),
                    'periodo_anterior':  round(v_anterior, 2),
                    'variacion_absoluta':  round(var_abs, 2),
                    'variacion_porcentual': round(var_pct, 2) if var_pct is not None else None,
                })
            return filas

        return {
            'empresa_id': empresa_id,
            'periodo_actual': {
                'carga_id':       carga_actual.carga_id,
                'nombre_archivo': carga_actual.nombre_archivo,
                'fecha':          carga_actual.fecha_carga.isoformat(),
            },
            'periodo_anterior': {
                'carga_id':       carga_anterior.carga_id,
                'nombre_archivo': carga_anterior.nombre_archivo,
                'fecha':          carga_anterior.fecha_carga.isoformat(),
            },
            'estado_situacion':  comparar(sit_actual, sit_anterior),
            'estado_resultados': comparar(res_actual, res_anterior),
            'total_cargas_disponibles': len(cargas),
        }, 200

    except Exception as e:
        import logging
        logging.error(f'Error en analisis horizontal: {e}')
        return {'error': 'No se pudo generar el análisis horizontal.'}, 500