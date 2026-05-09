from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from app.controllers.alerta_controller import listar_alertas, actualizar_estado_alerta, dashboard_stats
from app.controllers.notificacion_controller import (
    listar_notificaciones,
    contar_no_leidas,
    marcar_como_leida,
    marcar_todas_leidas,
    eliminar_notificacion,
)
from app.controllers.auditoria_controller import obtener_bitacora

from app.controllers.usuario_controller import obtener_perfil_completo

extra_bp = Blueprint('extra', __name__)

# ── Perfil ─────────────────────────────────────────────────────────────────
@extra_bp.route('/perfil', methods=['GET'])
def ruta_obtener_perfil():
    """Obtiene el perfil completo del usuario actual"""
    return obtener_perfil_completo()

# ── Auditoria / Bitácora ───────────────────────────────────────────────────
@extra_bp.route('/auditoria', methods=['GET'])
@jwt_required()
def ruta_obtener_bitacora():
    """Obtiene el log de actividades del sistema"""
    result, code = obtener_bitacora()
    return jsonify(result), code



# ── Dashboard ──────────────────────────────────────────────────────────────
@extra_bp.route('/dashboard/stats', methods=['GET'])
@jwt_required()
def ruta_dashboard_stats():
    """Estadisticas reales para el Dashboard"""
    result, code = dashboard_stats()
    return jsonify(result), code


# ── Alertas ────────────────────────────────────────────────────────────────
@extra_bp.route('/alertas', methods=['GET'])
@jwt_required()
def ruta_listar_alertas():
    """Lista alertas de fraude detectadas"""
    result, code = listar_alertas()
    return jsonify(result), code


@extra_bp.route('/alertas/<int:resultado_id>/estado', methods=['PATCH'])
@jwt_required()
def ruta_actualizar_estado(resultado_id):
    """Actualiza el estado de una alerta"""
    result, code = actualizar_estado_alerta(resultado_id)
    return jsonify(result), code


# ── Notificaciones ─────────────────────────────────────────────────────────
@extra_bp.route('/notificaciones', methods=['GET'])
@jwt_required()
def ruta_listar_notificaciones():
    result, code = listar_notificaciones()
    return jsonify(result), code


@extra_bp.route('/notificaciones/no-leidas', methods=['GET'])
@jwt_required()
def ruta_contar_no_leidas():
    result, code = contar_no_leidas()
    return jsonify(result), code


@extra_bp.route('/notificaciones/leer-todas', methods=['PATCH'])
@jwt_required()
def ruta_marcar_todas():
    result, code = marcar_todas_leidas()
    return jsonify(result), code


@extra_bp.route('/notificaciones/<int:notificacion_id>/leer', methods=['PATCH'])
@jwt_required()
def ruta_marcar_leida(notificacion_id):
    result, code = marcar_como_leida(notificacion_id)
    return jsonify(result), code


@extra_bp.route('/notificaciones/<int:notificacion_id>', methods=['DELETE'])
@jwt_required()
def ruta_eliminar_notificacion(notificacion_id):
    result, code = eliminar_notificacion(notificacion_id)
    return jsonify(result), code
