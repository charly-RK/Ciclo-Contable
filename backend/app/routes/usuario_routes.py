from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import UsuarioApp
from app.controllers.usuario_controller import (
    listar_usuarios, obtener_usuario, editar_usuario, eliminar_usuario,
    cambiar_estado_usuario, cambiar_rol_usuario, obtener_sesiones_usuario,
    listar_roles, crear_usuario_admin, reenviar_activacion
)

usuario_bp = Blueprint('usuario', __name__)

@usuario_bp.before_request
def require_admin():
    """Protege todas las rutas de este blueprint para que solo Administrador acceda.
    Las solicitudes OPTIONS (preflight CORS) se omiten para que Flask-CORS pueda responderlas."""
    from flask import request
    # Permitir que Flask-CORS maneje el preflight sin interrupcion
    if request.method == 'OPTIONS':
        return

    # Verificar JWT manualmente para poder excluir OPTIONS
    from flask_jwt_extended import verify_jwt_in_request
    try:
        verify_jwt_in_request()
    except Exception:
        return jsonify(msg="Token requerido o invalido."), 401

    usuario_id = get_jwt_identity()
    usuario = UsuarioApp.query.get(usuario_id)
    if not usuario or usuario.rol.nombre != 'Administrador':
        return jsonify(msg="Acceso denegado. Se requiere el rol de Administrador."), 403

# Rutas de usuarios
usuario_bp.add_url_rule('/roles', 'listar_roles', listar_roles, methods=['GET'])
usuario_bp.add_url_rule('/usuarios', 'listar_usuarios', listar_usuarios, methods=['GET'])
usuario_bp.add_url_rule('/usuarios', 'crear_usuario_admin', crear_usuario_admin, methods=['POST'])
usuario_bp.add_url_rule('/usuarios/<int:usuario_id>', 'obtener_usuario', obtener_usuario, methods=['GET'])
usuario_bp.add_url_rule('/usuarios/<int:usuario_id>', 'editar_usuario', editar_usuario, methods=['PUT'])
usuario_bp.add_url_rule('/usuarios/<int:usuario_id>', 'eliminar_usuario', eliminar_usuario, methods=['DELETE'])
usuario_bp.add_url_rule('/usuarios/<int:usuario_id>/estado', 'cambiar_estado_usuario', cambiar_estado_usuario, methods=['PATCH'])
usuario_bp.add_url_rule('/usuarios/<int:usuario_id>/rol', 'cambiar_rol_usuario', cambiar_rol_usuario, methods=['PATCH'])
usuario_bp.add_url_rule('/usuarios/<int:usuario_id>/sesiones', 'obtener_sesiones_usuario', obtener_sesiones_usuario, methods=['GET'])
usuario_bp.add_url_rule('/usuarios/<int:usuario_id>/reenviar-activacion', 'reenviar_activacion', reenviar_activacion, methods=['POST'])

