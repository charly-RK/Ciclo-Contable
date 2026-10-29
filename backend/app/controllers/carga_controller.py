from flask import request, jsonify
from werkzeug.utils import secure_filename
from datetime import datetime
import os
import mimetypes

from app.extensions import db
from app.models import CargaFinanciera, ResultadoFraude, EstadoSituacion, EstadoResultados, RatioFinanciero
import logging
from app.utils.proceso_etl import procesar_archivo_excel, validar_archivo

# Configuración
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'xlsx', 'xls', 'csv'}
ALLOWED_MIMES = {
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',  # .xlsx
    'application/vnd.ms-excel',  # .xls
    'text/csv',  # .csv
    'application/csv'  # .csv alternativo
}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20MB


def allowed_file(filename):
    """Verifica si la extensión del archivo es permitida"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def validar_mime_type(file):
    """Verifica el MIME type del archivo"""
    # Leer los primeros bytes para detectar el tipo
    file.seek(0)
    header = file.read(2048)
    file.seek(0)
    
    # Detectar MIME type
    mime = mimetypes.guess_type(file.filename)[0]
    
    return mime in ALLOWED_MIMES


import hashlib

def calcular_hash(file_stream):
    """Calcula el hash MD5 de un archivo"""
    hash_md5 = hashlib.md5()
    for chunk in iter(lambda: file_stream.read(4096), b""):
        hash_md5.update(chunk)
    file_stream.seek(0)
    return hash_md5.hexdigest()

def calcular_hash_archivo(filepath):
    """Calcula el hash MD5 de un archivo en disco"""
    hash_md5 = hashlib.md5()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(4096), b""):
            hash_md5.update(chunk)
    return hash_md5.hexdigest()

def upload_file(usuario_id):
    """Procesa la carga de un archivo financiero con validaciones completas"""
    try:
        try:
            usuario_id = int(usuario_id) if usuario_id is not None else None
        except (ValueError, TypeError):
            pass
        # Validar que se envió un archivo
        if 'file' not in request.files:
            return {'error': 'No se proporcionó ningún archivo'}, 400
        
        file = request.files['file']
        
        # Validar nombre de archivo
        if file.filename == '' or not file.filename:
            return {'error': 'Nombre de archivo vacío'}, 400
        
        # Validar extensión
        if not allowed_file(file.filename):
            return {
                'error': 'Tipo de archivo no permitido',
                'detalle': 'Solo se permiten archivos XLSX, XLS y CSV'
            }, 400
        
        # Validar tamaño del archivo
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)
        
        if file_size > MAX_FILE_SIZE:
            size_mb = file_size / (1024 * 1024)
            return {
                'error': 'Archivo excede el tamaño máximo',
                'detalle': f'El archivo pesa {size_mb:.2f}MB. Máximo permitido: 20MB'
            }, 400
        
        if file_size == 0:
            return {'error': 'El archivo está vacío'}, 400
        
        # VALIDACIÓN DE DUPLICADOS POR CONTENIDO (HASH MD5)
        # 1. Calcular hash del archivo entrante
        nuevo_hash = calcular_hash(file)
        
        # 2. Buscar archivos con el mismo tamaño (optimización)
        candidatos = CargaFinanciera.query.filter_by(
            usuario_id=usuario_id,
            tamano_archivo=file_size,
            estado='completed'
        ).all()
        
        # 3. Comparar hashes
        for candidato in candidatos:
            if os.path.exists(candidato.ruta_archivo):
                hash_existente = calcular_hash_archivo(candidato.ruta_archivo)
                if hash_existente == nuevo_hash:
                    return {
                        'error': 'Archivo duplicado',
                        'detalle': f'El archivo "{candidato.nombre_archivo}" subido el {candidato.fecha_carga.strftime("%d/%m/%Y")} tiene exactamente el mismo contenido.'
                    }, 409
        
        # Validar MIME type (seguridad adicional)
        if not validar_mime_type(file):
            return {
                'error': 'Tipo de archivo no válido',
                'detalle': 'El contenido del archivo no coincide con la extensión'
            }, 400
        
        # Crear directorio de uploads si no existe
        if not os.path.exists(UPLOAD_FOLDER):
            os.makedirs(UPLOAD_FOLDER)
        
        # Sanitizar nombre de archivo y agregar timestamp
        filename = secure_filename(file.filename)
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        extension = filename.rsplit('.', 1)[1].lower()
        filename_sistema = f"{timestamp}_{filename}"
        filepath = os.path.join(UPLOAD_FOLDER, filename_sistema)
        
        # Guardar archivo
        file.save(filepath)
        
        # Obtener MIME type
        mime_type = mimetypes.guess_type(filename)[0] or 'application/octet-stream'
        
        # Crear registro en base de datos
        carga = CargaFinanciera(
            usuario_id=usuario_id,
            nombre_archivo=filename,
            nombre_archivo_sistema=filename_sistema,
            ruta_archivo=filepath,
            tamano_archivo=file_size,
            tipo_archivo=mime_type,
            extension_archivo=extension,
            estado='pending',
            progreso=0
        )
        
        db.session.add(carga)
        db.session.commit()
        
        # Procesar archivo automáticamente
        result, status_code = procesar_archivo_excel(carga.carga_id, usuario_id)
        
        if status_code == 200:
            return {
                'message': 'Archivo subido y procesado correctamente',
                'carga_id': carga.carga_id,
                'nombre_archivo': filename,
                'tamano_archivo': file_size,
                'estado': 'completed',
                **result
            }, 200
        else:
            # Si hubo error en el procesamiento, actualizar estado
            carga.estado = 'error'
            carga.errores = [result.get('error', 'Error desconocido')]
            db.session.commit()
            return result, status_code
            
    except Exception as e:
        logging.error(f'Error al procesar archivo: {e}')
        return {
            'error': 'No se pudo procesar el archivo contable. Verifique que el formato y las columnas sean correctas.'
        }, 500


def listar_cargas(usuario_id):
    """Lista todas las cargas del usuario"""
    try:
        try:
            usuario_id = int(usuario_id) if usuario_id is not None else None
        except (ValueError, TypeError):
            pass
        cargas = CargaFinanciera.obtener_archivos_usuario(usuario_id)
        return {
            'cargas': [carga.to_dict() for carga in cargas],
            'total': len(cargas)
        }, 200
    except Exception as e:
        logging.error(f'Error al listar cargas: {e}')
        return {'error': 'No se pudieron obtener los archivos cargados.'}, 500


def obtener_carga(carga_id, usuario_id):
    """Obtiene detalles de una carga específica"""
    try:
        try:
            usuario_id = int(usuario_id) if usuario_id is not None else None
        except (ValueError, TypeError):
            pass
        carga = CargaFinanciera.query.filter_by(
            carga_id=carga_id,
            usuario_id=usuario_id
        ).first()
        
        if not carga:
            return {'error': 'Carga no encontrada'}, 404
        
        return carga.to_dict(), 200
    except Exception as e:
        logging.error(f'Error al obtener carga: {e}')
        return {'error': 'No se pudo obtener los datos del archivo seleccionado.'}, 500


def eliminar_carga(carga_id, usuario_id):
    """Elimina una carga y su archivo asociado respetando el orden de FK"""
    try:
        try:
            usuario_id = int(usuario_id) if usuario_id is not None else None
        except (ValueError, TypeError):
            pass
        carga = CargaFinanciera.query.filter_by(
            carga_id=carga_id,
            usuario_id=usuario_id
        ).first()
        
        if not carga:
            return {'error': 'Carga no encontrada'}, 404
        
        # Eliminar en orden para respetar las FK
        RatioFinanciero.query.filter_by(carga_id=carga_id).delete()
        ResultadoFraude.query.filter_by(carga_id=carga_id).delete()
        EstadoSituacion.query.filter_by(carga_id=carga_id).delete()
        EstadoResultados.query.filter_by(carga_id=carga_id).delete()
        
        # Eliminar archivo fisico si existe
        if os.path.exists(carga.ruta_archivo):
            os.remove(carga.ruta_archivo)
        
        # Eliminar registro de base de datos
        db.session.delete(carga)
        db.session.commit()
        
        return {'message': 'Carga eliminada correctamente'}, 200
    except Exception as e:
        db.session.rollback()
        logging.error(f'Error al eliminar carga: {e}')
        return {'error': 'No se pudo eliminar el archivo. Por favor intente más tarde.'}, 500
