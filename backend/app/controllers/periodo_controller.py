from flask import jsonify, request
from app.extensions import db
from app.models.periodo_fiscal import PeriodoFiscal
from app.models.empresa import Empresa
from datetime import datetime

def listar_periodos(empresa_id):
    try:
        periodos = PeriodoFiscal.query.filter_by(empresa_id=empresa_id).order_by(PeriodoFiscal.año.desc(), PeriodoFiscal.mes.desc()).all()
        result = []
        for p in periodos:
            result.append({
                'periodo_id': p.periodo_id,
                'tipo_periodo': p.tipo_periodo,
                'año': p.año,
                'mes': p.mes,
                'trimestre': p.trimestre,
                'fecha_inicio': p.fecha_inicio.isoformat(),
                'fecha_fin': p.fecha_fin.isoformat(),
                'cerrado': p.cerrado,
                'observaciones': p.observaciones
            })
        return jsonify({'periodos': result}), 200
    except Exception as e:
        import logging
        logging.error(f'Error al listar periodos: {e}')
        return jsonify({'error': 'No se pudieron obtener los periodos fiscales.'}), 500

def crear_periodo(empresa_id):
    try:
        data = request.json
        
        # Validaciones básicas
        if not data.get('tipo_periodo') or not data.get('año') or not data.get('fecha_inicio') or not data.get('fecha_fin'):
            return jsonify({'error': 'Faltan datos requeridos'}), 400
            
        # Verificar duplicados
        existente = PeriodoFiscal.query.filter_by(
            empresa_id=empresa_id,
            tipo_periodo=data['tipo_periodo'],
            año=data['año'],
            mes=data.get('mes'),
            trimestre=data.get('trimestre')
        ).first()
        
        if existente:
            return jsonify({'error': 'Ya existe un periodo fiscal con estas características'}), 409

        nuevo_periodo = PeriodoFiscal(
            empresa_id=empresa_id,
            tipo_periodo=data['tipo_periodo'],
            año=data['año'],
            mes=data.get('mes'),
            trimestre=data.get('trimestre'),
            fecha_inicio=datetime.strptime(data['fecha_inicio'], '%Y-%m-%d').date(),
            fecha_fin=datetime.strptime(data['fecha_fin'], '%Y-%m-%d').date(),
            observaciones=data.get('observaciones')
        )
        
        db.session.add(nuevo_periodo)
        db.session.commit()
        
        return jsonify({'message': 'Periodo fiscal creado exitosamente', 'periodo_id': nuevo_periodo.periodo_id}), 201
        
    except Exception as e:
        db.session.rollback()
        import logging
        logging.error(f'Error al crear periodo: {e}')
        return jsonify({'error': 'No se pudo crear el periodo fiscal.'}), 500

def eliminar_periodo(periodo_id):
    try:
        periodo = PeriodoFiscal.query.get(periodo_id)
        if not periodo:
            return jsonify({'error': 'Periodo no encontrado'}), 404
            
        # Verificar si tiene cargas asociadas
        if periodo.cargas:
            return jsonify({'error': 'No se puede eliminar un periodo que tiene cargas financieras asociadas'}), 409
            
        db.session.delete(periodo)
        db.session.commit()
        return jsonify({'message': 'Periodo eliminado'}), 200
    except Exception as e:
        db.session.rollback()
        import logging
        logging.error(f'Error al eliminar periodo: {e}')
        return jsonify({'error': 'No se pudo eliminar el periodo fiscal.'}), 500
