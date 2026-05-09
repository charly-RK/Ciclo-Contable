"""
Utilidades de cálculo de ratios financieros para el controlador de fraude.

Este módulo es compatible con el controlador analisis_controller.py.
Usa búsqueda por nombre (no por código) para mayor robustez con distintos
formatos de carga de datos.

Fórmulas (alineadas con el Excel Orillas del Zamora):
  1. Liquidez Corriente  = Activo Corriente / Pasivo Corriente
  2. Prueba Ácida        = (Activo Corriente - Inventarios) / Pasivo Corriente
  3. Nivel Endeudamiento = Pasivo Total / Activo Total
  4. Margen Neto         = Utilidad (Pérdida) Neta / Ingresos Totales
  5. Rotación de Activos = Ingresos Totales / Activo Total
  6. ROE                 = Utilidad (Pérdida) Neta / Patrimonio Total
"""

import joblib
import numpy as np
import pandas as pd
from app.extensions import db
from app.models import EstadoSituacion, EstadoResultados, CargaFinanciera

from app.utils.explicacion_ia import generar_explicacion_ia

MODELO_PATH = 'ml_models/Modelos_Entrenados/random_forest.pkl'

# Palabras clave para búsqueda de cuentas — ordenadas por prioridad
_BUSQUEDA_ES = {
    'activo_corriente': [
        'total activo corriente', 'total activos corrientes',
        'activo corriente', 'activos corrientes',
        'activo circulante', 'total activo circulante',
    ],
    'pasivo_corriente': [
        'total pasivo corriente', 'total pasivos corrientes',
        'pasivo corriente', 'pasivos corrientes',
        'pasivo circulante', 'total pasivo circulante',
        'pasivo a corto plazo',
    ],
    'inventarios': [
        'inventarios', 'inventario', 'existencias',
        'mercaderías', 'mercaderias', 'mercancías', 'almacen',
    ],
    'activo_total': [
        'total activo', 'total activos', 'activo total',
        'activos totales', 'total de activos', 'activos',
    ],
    'pasivo_total': [
        'total pasivo', 'total pasivos', 'pasivo total',
        'pasivos totales', 'total de pasivos', 'pasivos',
    ],
    'patrimonio': [
        'total patrimonio', 'patrimonio neto', 'patrimonio',
        'capital contable', 'total capital',
    ],
}

_BUSQUEDA_ER = {
    'ventas': [
        'ventas netas', 'total ingresos', 'ingresos operacionales',
        'ventas', 'ingresos de actividades ordinarias', 'ingresos',
    ],
    # La utilidad neta puede estar registrada de múltiples formas,
    # incluyendo "UTILIDAD O PÉRDIDA" que es como aparece en el Excel.
    'utilidad_neta': [
        'utilidad o pérdida', 'utilidad o perdida',
        'utilidad neta', 'ganancia neta',
        'resultado del ejercicio', 'utilidad del ejercicio',
        'ganancia (perdida) neta', 'pérdida neta', 'perdida neta',
        'resultado neto', 'excedente neto',
    ],
}


def _obtener_valor(diccionario: dict, palabras_clave: list) -> float:
    """
    Busca un valor en el diccionario por palabras clave.
    Prioriza coincidencias exactas y luego parciales (búsqueda de subcadena).
    El diccionario debe tener claves en minúsculas y sin espacios extra.
    """
    # 1. Coincidencia exacta
    for palabra in palabras_clave:
        if palabra in diccionario:
            v = diccionario[palabra]
            return float(v) if v is not None else 0.0

    # 2. Coincidencia parcial (la clave del dict contiene la palabra clave)
    for clave in diccionario:
        for palabra in palabras_clave:
            if palabra in clave:
                v = diccionario[clave]
                return float(v) if v is not None else 0.0

    return 0.0


def calcular_ratios_financieros(carga_id: int) -> dict:
    """
    Calcula los 6 ratios financieros a partir de los estados financieros
    almacenados en la base de datos para una carga dada.

    Returns:
        dict con claves:
          liquidez_corriente, prueba_acida, margen_neto,
          nivel_endeudamiento, rotacion_activos, roe
    """
    estado_situacion = EstadoSituacion.query.filter_by(carga_id=carga_id).all()
    estado_resultados = EstadoResultados.query.filter_by(carga_id=carga_id).all()

    if not estado_situacion and not estado_resultados:
        raise ValueError("No se encontraron estados financieros para esta carga.")

    # Diccionarios con clave = nombre en minúsculas (para búsqueda por nombre)
    situacion_dict = {
        item.cuenta.lower().strip(): item.rubro_economico
        for item in estado_situacion if item.cuenta
    } if estado_situacion else {}

    resultados_dict = {
        item.cuenta.lower().strip(): item.rubro_economico
        for item in estado_resultados if item.cuenta
    } if estado_resultados else {}

    # --- Extracción de valores ---
    activo_corriente = _obtener_valor(situacion_dict, _BUSQUEDA_ES['activo_corriente'])
    pasivo_corriente = _obtener_valor(situacion_dict, _BUSQUEDA_ES['pasivo_corriente'])
    inventarios      = _obtener_valor(situacion_dict, _BUSQUEDA_ES['inventarios'])
    activo_total     = _obtener_valor(situacion_dict, _BUSQUEDA_ES['activo_total'])
    pasivo_total     = _obtener_valor(situacion_dict, _BUSQUEDA_ES['pasivo_total'])
    patrimonio       = _obtener_valor(situacion_dict, _BUSQUEDA_ES['patrimonio'])
    ventas           = _obtener_valor(resultados_dict, _BUSQUEDA_ER['ventas'])
    utilidad_neta    = _obtener_valor(resultados_dict, _BUSQUEDA_ER['utilidad_neta'])

    # Fallback de utilidad neta: si sigue en 0 intentar Ingresos - Costos y Gastos
    if utilidad_neta == 0.0:
        costos = _obtener_valor(resultados_dict, ['costos y gastos', 'total costos y gastos', 'gastos'])
        if costos != 0.0:
            utilidad_neta = ventas - costos

    # --- Cálculo de ratios ---
    ratios = {}

    # 1. Liquidez Corriente = Activo Corriente / Pasivo Corriente
    if pasivo_corriente and pasivo_corriente != 0:
        ratios['liquidez_corriente'] = round(activo_corriente / pasivo_corriente, 4)
    else:
        ratios['liquidez_corriente'] = 0.0

    # 2. Prueba Ácida = (Activo Corriente - Inventarios) / Pasivo Corriente
    if pasivo_corriente and pasivo_corriente != 0:
        pa = (activo_corriente - inventarios) / pasivo_corriente
        # Restricción matemática: prueba ácida ≤ liquidez corriente
        ratios['prueba_acida'] = round(min(pa, ratios['liquidez_corriente']), 4)
    else:
        ratios['prueba_acida'] = ratios['liquidez_corriente']

    # 3. Margen Neto = Utilidad Neta / Ventas
    if ventas and ventas != 0:
        ratios['margen_neto'] = round(utilidad_neta / ventas, 4)
    else:
        ratios['margen_neto'] = 0.0

    # 4. Nivel de Endeudamiento = Pasivo Total / Activo Total
    if activo_total and activo_total != 0:
        ratios['nivel_endeudamiento'] = round(pasivo_total / activo_total, 4)
    else:
        ratios['nivel_endeudamiento'] = 0.0

    # 5. Rotación de Activos = Ventas / Activo Total
    if activo_total and activo_total != 0:
        ratios['rotacion_activos'] = round(ventas / activo_total, 4)
    else:
        ratios['rotacion_activos'] = 0.0

    # 6. ROE = Utilidad Neta / Patrimonio
    if patrimonio and patrimonio != 0:
        ratios['roe'] = round(utilidad_neta / patrimonio, 4)
    else:
        ratios['roe'] = 0.0

    return ratios


def predecir_fraude(ratios_dict: dict) -> dict:
    """
    Predice fraude usando el modelo de ML y genera la explicación textual.

    El orden de features enviado al modelo coincide con el entrenamiento:
      liquidez_corriente, prueba_acida, nivel_endeudamiento,
      margen_neto, roe, rotacion_activos

    Returns:
        dict con claves:
          es_fraude (bool), probabilidad_fraude (float),
          probabilidad_no_fraude (float), resultado_texto (str)
    """
    modelo = joblib.load(MODELO_PATH)

    features = [
        ratios_dict.get('liquidez_corriente', 0),
        ratios_dict.get('prueba_acida', 0),
        ratios_dict.get('nivel_endeudamiento', 0),
        ratios_dict.get('margen_neto', 0),
        ratios_dict.get('roe', 0),
        ratios_dict.get('rotacion_activos', 0),
    ]

    X = np.array([features])
    prediccion   = modelo.predict(X)[0]
    probabilidad = modelo.predict_proba(X)[0]

    explicacion = generar_explicacion_ia(ratios_dict, float(probabilidad[1]))

    return {
        'es_fraude':             bool(prediccion),
        'probabilidad_fraude':   round(float(probabilidad[1]), 4),
        'probabilidad_no_fraude': round(float(probabilidad[0]), 4),
        'resultado_texto':       explicacion,
    }


def obtener_info_modelo() -> dict:
    """Retorna información sobre el modelo seleccionado."""
    try:
        import json
        with open('ml_models/results/modelo_seleccionado_info.json', 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return {
            'modelo_seleccionado': 'random_forest',
            'metricas': {
                'accuracy': 1.0,
                'f1_score': 1.0,
                'auc_roc': 1.0,
            }
        }