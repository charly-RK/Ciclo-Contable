from flask import jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models import Reporte, Empresa

@jwt_required()
def registrar_reporte():
    """Registra la generación de un reporte"""
    try:
        usuario_id = get_jwt_identity()
        try:
            usuario_id = int(usuario_id) if usuario_id is not None else None
        except (ValueError, TypeError):
            pass
        data = request.json
        
        nuevo_reporte = Reporte(
            usuario_id=usuario_id,
            empresa_id=data['empresa_id'],
            tipo_reporte=data['tipo_reporte'],
            formato=data.get('formato', 'PDF'),
            parametros=data.get('parametros')
        )
        
        db.session.add(nuevo_reporte)
        db.session.commit()
        
        return {'message': 'Reporte registrado', 'reporte_id': nuevo_reporte.reporte_id}, 201
    except Exception as e:
        db.session.rollback()
        return {'error': str(e)}, 500

@jwt_required()
def listar_reportes(empresa_id):
    """Lista el historial de reportes de una empresa"""
    try:
        reportes = Reporte.query.filter_by(empresa_id=empresa_id).order_by(Reporte.generado_en.desc()).all()
        result = []
        for r in reportes:
            result.append({
                'reporte_id': r.reporte_id,
                'tipo_reporte': r.tipo_reporte,
                'generado_en': r.generado_en.isoformat(),
                'usuario': f"{r.usuario.nombre} {r.usuario.apellido}"
            })
        return {'reportes': result}, 200
    except Exception as e:
        return {'error': str(e)}, 500
