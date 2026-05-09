from flask import Blueprint, request
from app.controllers.empresa_controller import (
    listar_empresas,
    obtener_empresa,
    actualizar_empresa,
    eliminar_empresa
)

empresa_bp = Blueprint('empresa', __name__)


@empresa_bp.route('/empresas', methods=['GET'])
def ruta_listar_empresas():
    """Listar todas las empresas"""
    result, status_code = listar_empresas()
    return result, status_code


@empresa_bp.route('/empresas/<int:empresa_id>', methods=['GET'])
def ruta_obtener_empresa(empresa_id):
    """Obtener detalles de una empresa"""
    result, status_code = obtener_empresa(empresa_id)
    return result, status_code

@empresa_bp.route('/empresas/<int:empresa_id>', methods=['PUT'])
def ruta_actualizar_empresa(empresa_id):
    """Actualizar empresa"""
    result, status_code = actualizar_empresa(empresa_id)
    return result, status_code

@empresa_bp.route('/empresas/<int:empresa_id>', methods=['DELETE'])
def ruta_eliminar_empresa(empresa_id):
    """Eliminar empresa"""
    result, status_code = eliminar_empresa(empresa_id)
    return result, status_code

# Rutas de Sectores
@empresa_bp.route('/sectores', methods=['GET'])
def ruta_listar_sectores():
    """Listar sectores"""
    result, status_code = listar_sectores()
    return result, status_code

@empresa_bp.route('/sectores', methods=['POST'])
def ruta_crear_sector():
    """Crear sector"""
    result, status_code = crear_sector()
    return result, status_code

# Rutas de Contactos
@empresa_bp.route('/empresas/<int:empresa_id>/contactos', methods=['POST'])
def ruta_agregar_contacto(empresa_id):
    """Agregar contacto a empresa"""
    result, status_code = agregar_contacto(empresa_id)
    return result, status_code

@empresa_bp.route('/contactos/<int:contacto_id>', methods=['DELETE'])
def ruta_eliminar_contacto(contacto_id):
    """Eliminar contacto"""
    result, status_code = eliminar_contacto(contacto_id)
    return result, status_code
