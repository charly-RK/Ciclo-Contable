from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from app.controllers.analisis_controller import (
    analizar_carga,
    obtener_analisis,
    listar_analisis_empresa,
    listar_todos_analisis,
    obtener_metricas_modelos,
    obtener_modelo_seleccionado
)

analisis_bp = Blueprint('analisis', __name__)


@analisis_bp.route('/analisis/ejecutar/<int:carga_id>', methods=['POST'])
@jwt_required()
def ruta_analizar_carga(carga_id):
    """Ejecutar análisis de fraude para una carga"""
    result, status_code = analizar_carga(carga_id)
    return jsonify(result), status_code


@analisis_bp.route('/analisis/<int:carga_id>', methods=['GET'])
@jwt_required()
def ruta_obtener_analisis(carga_id):
    """Obtener resultado de análisis de una carga"""
    result, status_code = obtener_analisis(carga_id)
    return jsonify(result), status_code


@analisis_bp.route('/analisis/empresa/<int:empresa_id>', methods=['GET'])
@jwt_required()
def ruta_listar_analisis_empresa(empresa_id):
    """Listar todos los análisis de una empresa"""
    result, status_code = listar_analisis_empresa(empresa_id)
    return jsonify(result), status_code


@analisis_bp.route('/analisis/todos', methods=['GET'])
@jwt_required()
def ruta_listar_todos_analisis():
    """Listar todos los análisis de todas las empresas"""
    result, status_code = listar_todos_analisis()
    return jsonify(result), status_code


@analisis_bp.route('/analisis/modelos/metricas', methods=['GET'])
def ruta_obtener_metricas_modelos():
    """Obtener métricas de comparación de modelos ML"""
    result, status_code = obtener_metricas_modelos()
    return jsonify(result), status_code


@analisis_bp.route('/analisis/modelos/seleccionado', methods=['GET'])
def ruta_obtener_modelo_seleccionado():
    """Obtener información del modelo seleccionado"""
    result, status_code = obtener_modelo_seleccionado()
    return jsonify(result), status_code

# --- Nuevas Rutas ---
from app.controllers.reporte_controller import registrar_reporte, listar_reportes

@analisis_bp.route('/analisis/reportes', methods=['POST'])
@jwt_required()
def ruta_registrar_reporte():
    result, status_code = registrar_reporte()
    return jsonify(result), status_code

@analisis_bp.route('/analisis/reportes/<int:empresa_id>', methods=['GET'])
@jwt_required()
def ruta_listar_reportes(empresa_id):
    result, status_code = listar_reportes(empresa_id)
    return jsonify(result), status_code
