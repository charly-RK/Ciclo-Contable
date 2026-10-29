from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.controllers.carga_controller import (
    upload_file,
    listar_cargas,
    obtener_carga,
    eliminar_carga
)

upload_bp = Blueprint('upload', __name__)


@upload_bp.route('/upload', methods=['POST'])
@jwt_required()
def ruta_upload_file():
    """Subir un nuevo archivo financiero"""
    usuario_id = get_jwt_identity()
    try:
        usuario_id = int(usuario_id) if usuario_id is not None else None
    except (ValueError, TypeError):
        pass
    result, status_code = upload_file(usuario_id)
    return jsonify(result), status_code


@upload_bp.route('/cargas', methods=['GET'])
@jwt_required()
def ruta_listar_cargas():
    """Listar todas las cargas del usuario"""
    usuario_id = get_jwt_identity()
    try:
        usuario_id = int(usuario_id) if usuario_id is not None else None
    except (ValueError, TypeError):
        pass
    result, status_code = listar_cargas(usuario_id)
    return jsonify(result), status_code


@upload_bp.route('/cargas/<int:carga_id>', methods=['GET'])
@jwt_required()
def ruta_obtener_carga(carga_id):
    """Obtener detalles de una carga específica"""
    usuario_id = get_jwt_identity()
    try:
        usuario_id = int(usuario_id) if usuario_id is not None else None
    except (ValueError, TypeError):
        pass
    result, status_code = obtener_carga(carga_id, usuario_id)
    return jsonify(result), status_code


@upload_bp.route('/cargas/<int:carga_id>', methods=['DELETE'])
@jwt_required()
def ruta_eliminar_carga(carga_id):
    """Eliminar una carga"""
    usuario_id = get_jwt_identity()
    try:
        usuario_id = int(usuario_id) if usuario_id is not None else None
    except (ValueError, TypeError):
        pass
    result, status_code = eliminar_carga(carga_id, usuario_id)
    return jsonify(result), status_code
