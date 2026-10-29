from flask import jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models import Empresa, CargaFinanciera, ResultadoFraude, EstadoSituacion, EstadoResultados, Reporte, RatioFinanciero, PeriodoFiscal
import logging
from sqlalchemy import func


@jwt_required()
def listar_empresas():
    """Lista todas las empresas con sus estadísticas"""
    try:
        # Obtener todas las empresas
        empresas = Empresa.query.all()
        
        empresas_data = []
        for empresa in empresas:
            # Contar cargas de esta empresa
            total_cargas = CargaFinanciera.query.filter_by(empresa_id=empresa.empresa_id).count()
            
            # Obtener última carga
            ultima_carga = CargaFinanciera.query.filter_by(
                empresa_id=empresa.empresa_id
            ).order_by(CargaFinanciera.fecha_carga.desc()).first()
            
            # Obtener último análisis
            ultimo_analisis = None
            if ultima_carga:
                # Buscar análisis de la última carga
                analisis = ResultadoFraude.query.filter_by(carga_id=ultima_carga.carga_id).order_by(ResultadoFraude.analizado_en.desc()).first()
                if analisis:
                    ultimo_analisis = {
                        'probabilidad_fraude': float(analisis.probabilidad_fraude),
                        'resultado_texto': analisis.resultado_texto,
                        'analizado_en': analisis.analizado_en.isoformat(),
                        'carga_id': ultima_carga.carga_id
                    }
            
            empresas_data.append({
                'empresa_id': empresa.empresa_id,
                'nombre': empresa.nombre,
                'ruc': empresa.ruc,
                'razon_social': empresa.razon_social,
                'direccion': empresa.direccion,
                'telefono': empresa.telefono,
                'email_contacto': empresa.email_contacto,
                'total_cargas': total_cargas,
                'ultima_carga': ultima_carga.fecha_carga.isoformat() if ultima_carga else None,
                'estado_ultima_carga': ultima_carga.estado if ultima_carga else None,
                'ultimo_analisis': ultimo_analisis
            })
        
        return {
            'empresas': empresas_data,
            'total': len(empresas_data)
        }, 200
        
    except Exception as e:
        logging.error(f'Error al listar empresas: {e}')
        return {'error': 'No se pudo obtener la lista de empresas.'}, 500


@jwt_required()
def obtener_empresa(empresa_id):
    """Obtiene detalles de una empresa específica"""
    try:
        empresa = Empresa.query.get(empresa_id)
        
        if not empresa:
            return {'error': 'Empresa no encontrada'}, 404
        
        # Obtener todas las cargas de esta empresa
        cargas = CargaFinanciera.query.filter_by(
            empresa_id=empresa_id
        ).order_by(CargaFinanciera.fecha_carga.desc()).all()
        
        return {
            'empresa_id': empresa.empresa_id,
            'nombre': empresa.nombre,
            'ruc': empresa.ruc,
            'razon_social': empresa.razon_social,
            'direccion': empresa.direccion,
            'telefono': empresa.telefono,
            'email_contacto': empresa.email_contacto,
            'cargas': [
                {
                    'carga_id': carga.carga_id,
                    'nombre_archivo': carga.nombre_archivo,
                    'fecha_carga': carga.fecha_carga.isoformat(),
                    'estado': carga.estado,
                    'progreso': carga.progreso,
                    'filas_procesadas': carga.filas_procesadas
                }
                for carga in cargas
            ],
            'total_cargas': len(cargas)
        }, 200
        
    except Exception as e:
        logging.error(f'Error al obtener empresa: {e}')
        return {'error': 'No se pudieron obtener los datos de la empresa.'}, 500

# --- ACTUALIZACIÓN EMPRESA ---

@jwt_required()
def actualizar_empresa(empresa_id):
    """Actualiza datos de la empresa (sector, info básica)"""
    try:
        empresa = Empresa.query.get(empresa_id)
        if not empresa:
            return {'error': 'Empresa no encontrada'}, 404
            
        data = request.get_json()
        if 'direccion' in data:
            empresa.direccion = data['direccion']
        if 'telefono' in data:
            empresa.telefono = data['telefono']
        if 'email_contacto' in data:
            empresa.email_contacto = data['email_contacto']
            
        db.session.commit()
        return {'message': 'Empresa actualizada'}, 200
    except Exception as e:
        db.session.rollback()
        logging.error(f'Error al actualizar empresa: {e}')
        return {'error': 'No se pudo actualizar la información de la empresa.'}, 500

@jwt_required()
def eliminar_empresa(empresa_id):
    """Elimina una empresa, sus archivos fisicos y todos sus datos en cascada"""
    try:
        import os
        empresa = Empresa.query.get(empresa_id)
        if not empresa:
            return {'error': 'Empresa no encontrada'}, 404

        cargas = CargaFinanciera.query.filter_by(empresa_id=empresa_id).all()
        archivos_eliminados = 0

        for carga in cargas:
            # 0. Borrar ratios financieros
            RatioFinanciero.query.filter_by(carga_id=carga.carga_id).delete()
            # 1. Borrar resultados de fraude (referencia a carga)
            ResultadoFraude.query.filter_by(carga_id=carga.carga_id).delete()
            # 2. Borrar estado de situacion
            EstadoSituacion.query.filter_by(carga_id=carga.carga_id).delete()
            # 3. Borrar estado de resultados
            EstadoResultados.query.filter_by(carga_id=carga.carga_id).delete()
            # 4. Eliminar archivo fisico del disco
            if carga.ruta_archivo and os.path.exists(carga.ruta_archivo):
                try:
                    os.remove(carga.ruta_archivo)
                    archivos_eliminados += 1
                except OSError:
                    pass

        # 5. Borrar las cargas
        CargaFinanciera.query.filter_by(empresa_id=empresa_id).delete()

        # 6. Borrar reportes asociados
        Reporte.query.filter_by(empresa_id=empresa_id).delete()

        # 7. Borrar periodos asociados
        PeriodoFiscal.query.filter_by(empresa_id=empresa_id).delete()

        # 8. Borrar la empresa
        db.session.delete(empresa)
        db.session.commit()

        return {
            'message': 'Empresa eliminada exitosamente',
            'archivos_eliminados': archivos_eliminados
        }, 200
    except Exception as e:
        db.session.rollback()
        logging.error(f'Error al eliminar empresa {empresa_id}: {str(e)}')
        return {'error': 'No se pudo eliminar la empresa. Por favor verifique que no tenga dependencias o intente más tarde.'}, 500
