from flask import Blueprint
from app.controllers.periodo_controller import listar_periodos, crear_periodo, eliminar_periodo

periodo_bp = Blueprint('periodo', __name__)

@periodo_bp.route('/empresas/<int:empresa_id>/periodos', methods=['GET'])
def ruta_listar_periodos(empresa_id):
    """Listar periodos fiscales de una empresa"""
    result, status_code = listar_periodos(empresa_id)
    return result, status_code

@periodo_bp.route('/empresas/<int:empresa_id>/periodos', methods=['POST'])
def ruta_crear_periodo(empresa_id):
    """Crear un nuevo periodo fiscal"""
    result, status_code = crear_periodo(empresa_id)
    return result, status_code

@periodo_bp.route('/periodos/<int:periodo_id>', methods=['DELETE'])
def ruta_eliminar_periodo(periodo_id):
    """Eliminar un periodo fiscal"""
    result, status_code = eliminar_periodo(periodo_id)
    return result, status_code
