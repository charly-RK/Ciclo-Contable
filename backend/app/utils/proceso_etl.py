import os
import pandas as pd
import hashlib
from werkzeug.utils import secure_filename
from datetime import datetime
from cryptography.fernet import Fernet

from app.extensions import db
from app.models import Empresa, CargaFinanciera, EstadoResultados, EstadoSituacion

UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'csv', 'xlsx', 'xls'}
MAX_FILE_SIZE_MB = 20  # Actualizado a 20MB


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def validar_y_limpiar_hoja(df):
    errores = []
    # Eliminar columnas y filas vacías completamente
    df = df.dropna(how="all", axis=1).dropna(how="all", axis=0)

    col_cuenta = None
    col_rubro = None

    # Buscar columnas por contenido en la primera fila
    for col in df.columns:
        primer_valor = str(df[col].iloc[0]) if not pd.isna(df[col].iloc[0]) else ""
        if "Cuenta" in primer_valor:
            col_cuenta = col
        if "Rúbro Económico" in primer_valor or "Rubro Económico" in primer_valor:
            col_rubro = col

    # Si no encuentra columnas por contenido, asignar últimas dos con datos
    if col_cuenta is None or col_rubro is None:
        non_empty_cols = df.dropna(axis=1, how='all').columns.tolist()
        if len(non_empty_cols) >= 2:
            col_cuenta = col_cuenta or non_empty_cols[-2]
            col_rubro = col_rubro or non_empty_cols[-1]
        else:
            errores.append("No se encontraron columnas adecuadas para 'Cuenta' y 'Rubro Económico'.")
            return df, errores

    # Eliminar filas donde la primera columna (código) esté vacía o sea "Código"
    df = df[df.iloc[:, 0].notna() & (df.iloc[:, 0].astype(str).str.strip().str.lower() != "código")]

    # Renombrar columnas para estandarizar
    df = df.rename(columns={
        df.columns[0]: "codigo",
        col_cuenta: "cuenta",
        col_rubro: "rubro_economico"
    })

    # Limpiar valores rubro económico: poner 0 si vacío o no válido
    df["rubro_economico"] = df["rubro_economico"].apply(
        lambda x: 0 if pd.isna(x) or str(x).strip().lower() in ['', 'nan', 'none'] else x
    )

    df.reset_index(drop=True, inplace=True)
    return df, errores


def guardar_datos_financieros(carga_id, estado_resultados_list, estado_situacion_list):
    # Borrar datos anteriores si existen
    EstadoResultados.query.filter_by(carga_id=carga_id).delete()
    EstadoSituacion.query.filter_by(carga_id=carga_id).delete()
    db.session.commit()  # Confirmar eliminación antes de insertar

    # Insertar Estado de Resultados
    for er in estado_resultados_list:
        codigo = er.get('codigo')
        if not codigo or str(codigo).strip().lower() == 'código':
            continue

        try:
            rubro = float(str(er.get('rubro_economico', 0)).replace(',', '').strip())
        except (ValueError, TypeError):
            rubro = 0.0

        registro_er = EstadoResultados(
            carga_id=carga_id,
            codigo=str(codigo).strip(),
            cuenta=er.get('cuenta', '').strip() if er.get('cuenta') else '',
            rubro_economico=rubro
        )
        db.session.add(registro_er)

    # Insertar Estado de Situación
    for es in estado_situacion_list:
        codigo = es.get('codigo')
        if not codigo or str(codigo).strip().lower() == 'código':
            continue

        try:
            rubro = float(str(es.get('rubro_economico', 0)).replace(',', '').strip())
        except (ValueError, TypeError):
            rubro = 0.0

        registro_es = EstadoSituacion(
            carga_id=carga_id,
            codigo=str(codigo).strip(),
            cuenta=es.get('cuenta', '').strip() if es.get('cuenta') else '',
            rubro_economico=rubro
        )
        db.session.add(registro_es)

    db.session.commit()


def validar_archivo(file):
    """Validación adicional de archivo (placeholder para futuras validaciones)"""
    return True


def procesar_formato_parroquia(filepath):
    """
    Extrae los datos financieros del formato específico de la Parroquia.
    Dado que este formato no tiene códigos, se asignará un string vacío al código.
    """
    errores = []
    estado_resultados_list = []
    estado_situacion_list = [] # Este formato no parece tener Balance General/Situación
    empresa_info = {
        'nombre': 'Desconocido',
        'ruc': '9999999999999',
        'direccion': 'No especificada'
    }

    try:
        # 1. Leer la primera hoja sin encabezados, ya que es un formato muy desordenado
        df = pd.read_excel(filepath, sheet_name=0, header=None)

        # Extraer metadatos (opcional, pero útil)
        # La entidad parece estar en la fila 4 (índice 4), buscando donde diga "PARROQUIA"
        entidad_raw = "Desconocido"
        if len(df) > 4:
            fila_4 = df.iloc[4].astype(str).tolist()
            for celda in fila_4:
                if "PARROQUIA" in celda.upper():
                    entidad_raw = celda
                    break
            # Fallback
            if entidad_raw == "Desconocido" and len(df.columns) > 1 and str(df.iloc[4, 1]) != 'nan':
                entidad_raw = str(df.iloc[4, 1])

        # Limpiar el texto para que no salga "ZONA PASTORAL:" gigante
        if "ZONA PASTORAL:" in entidad_raw:
            entidad_raw = entidad_raw.split("PARROQUIA:")[-1].strip()
        elif "PARROQUIA:" in entidad_raw:
            entidad_raw = entidad_raw.split("PARROQUIA:")[-1].strip()
            
        empresa_info['nombre'] = entidad_raw

        # 2. Localizar dónde empiezan los datos
        inicio_datos = None
        for index, row in df.iterrows():
            celda = str(row[1]).strip().upper()
            if len(row) > 1 and ("INGRESOS DEL" in celda):
                inicio_datos = index + 1 # Los datos empiezan en la fila siguiente
                break
        
        if inicio_datos is None:
            errores.append("No se pudo identificar el inicio de los datos ('INGRESOS DEL AÑO').")
            return [], [], empresa_info, errores

        # 3. Extraer y limpiar los datos
        for i in range(inicio_datos, len(df)):
            if len(df.columns) < 4:
                continue
                
            cuenta = str(df.iloc[i, 1]).strip()
            valor_raw = df.iloc[i, 3] # El valor está en la columna 3 (índice 3)

            # --- Reglas de Limpieza ---
            if pd.isna(df.iloc[i, 1]) or not cuenta or cuenta.lower() == 'nan':
                continue

            if "SUB TOTAL" in cuenta.upper() or "TOTAL" in cuenta.upper() or cuenta.endswith(":"):
                 continue

            try:
                if pd.isna(valor_raw) or str(valor_raw).strip() == '':
                     rubro = 0.0
                else:
                     rubro = float(str(valor_raw).replace(',', '').strip())
            except (ValueError, TypeError):
                 rubro = 0.0

            # 4. Formatear para la base de datos
            estado_resultados_list.append({
                'codigo': 'S/C', # Agregamos S/C para que la función guardar_datos no ignore la fila
                'cuenta': cuenta,
                'rubro_economico': rubro
            })

    except Exception as e:
        errores.append(f"Error procesando el formato Parroquia: {str(e)}")

    return estado_resultados_list, estado_situacion_list, empresa_info, errores



def procesar_archivo_excel(carga_id, usuario_id):
    """Procesa un archivo Excel ya subido"""
    try:
        # Obtener registro de carga
        carga = CargaFinanciera.query.get(carga_id)
        if not carga:
            return {'error': 'Carga no encontrada'}, 404
        
        # Actualizar estado a processing
        carga.estado = 'processing'
        carga.progreso = 10
        db.session.commit()
        
        path_original = carga.ruta_archivo
        
        # Leer todas las hojas
        hojas = pd.read_excel(path_original, sheet_name=None)
        carga.progreso = 30
        db.session.commit()
        
        # Guardar nombres de hojas detectadas
        carga.hojas_detectadas = list(hojas.keys())
        db.session.commit()
        
        tipo_plantilla = 'DESCONOCIDO'
        hoja_sit_name = None
        hoja_res_name = None
        
        # Buscar hojas por nombre para identificar formato
        nombres_hojas = [k.lower() for k in hojas.keys()]
        for sheet_name in hojas.keys():
            sheet_name_upper = sheet_name.upper()
            if 'SIT' in sheet_name_upper or 'SITUACIÓN' in sheet_name_upper:
                hoja_sit_name = sheet_name
            elif 'RESULTADOS' in sheet_name_upper:
                hoja_res_name = sheet_name
                
        if hoja_sit_name and hoja_res_name:
            tipo_plantilla = 'COOPERATIVA'
        elif 'hoja 1' in nombres_hojas or 'balance' in nombres_hojas or len(nombres_hojas) == 1:
            tipo_plantilla = 'PARROQUIA'
        
        carga.progreso = 50
        db.session.commit()
        
        # Contadores de calidad
        filas_nulas_corregidas = 0
        warnings_calidad = []
        
        if tipo_plantilla == 'COOPERATIVA':
            hoja_sit = pd.read_excel(path_original, sheet_name=hoja_sit_name, skiprows=5)
            hoja_res = pd.read_excel(path_original, sheet_name=hoja_res_name, skiprows=5)
            
            # Contar nulos antes de limpiar
            nulos_sit = int(hoja_sit.isnull().sum().sum())
            nulos_res = int(hoja_res.isnull().sum().sum())
            filas_nulas_corregidas = nulos_sit + nulos_res
            
            hoja_sit, errores_sit = validar_y_limpiar_hoja(hoja_sit)
            hoja_res, errores_res = validar_y_limpiar_hoja(hoja_res)
            
            errores = errores_sit + errores_res
            if errores:
                carga.estado = 'error'
                carga.errores = errores
                db.session.commit()
                return {'error': 'Errores en el archivo', 'detalles': errores}, 400
                
            estado_situacion_list = hoja_sit.to_dict(orient='records')
            estado_resultados_list = hoja_res.to_dict(orient='records')
            
            primera_hoja = hojas[list(hojas.keys())[0]]
            empresa_nombre = primera_hoja.iloc[0, 1]
            empresa_ruc = primera_hoja.iloc[1, 1]
            empresa_dir = primera_hoja.iloc[2, 1]
            
            total_filas = len(hoja_sit) + len(hoja_res)
            
            if nulos_sit > 0 or nulos_res > 0:
                warnings_calidad.append(f"Se normalizaron {filas_nulas_corregidas} valores vacíos o nulos.")
            
        elif tipo_plantilla == 'PARROQUIA':
            estado_resultados_list, estado_situacion_list, empresa_info, errores = procesar_formato_parroquia(path_original)
            
            if errores:
                carga.estado = 'error'
                carga.errores = errores
                db.session.commit()
                return {'error': 'Errores en el archivo Parroquia', 'detalles': errores}, 400
                
            empresa_nombre = empresa_info['nombre']
            empresa_ruc = empresa_info['ruc']
            empresa_dir = empresa_info['direccion']
            
            total_filas = len(estado_resultados_list) + len(estado_situacion_list)
            warnings_calidad.append("Formato Parroquia: no contiene codigos de cuenta estandar. Se asigno S/C.")
            
        else:
            carga.estado = 'error'
            carga.errores = ['Formato de archivo no reconocido (No es Cooperativa ni Parroquia)']
            db.session.commit()
            return {'error': 'Formato de archivo no reconocido'}, 400
        
        carga.progreso = 70
        db.session.commit()
        
        # Obtener datos de empresa
        empresa = Empresa.query.filter_by(nombre=empresa_nombre).first()
        if not empresa:
            # Buscar por RUC como segunda opción
            empresa = Empresa.query.filter_by(ruc=empresa_ruc).first()
            
        if not empresa:
            # Prevenir violación de unicidad para el RUC por defecto de Parroquias
            if empresa_ruc == '9999999999999':
                import random
                empresa_ruc = f"999{random.randint(1000000000, 9999999999)}"
                
            empresa = Empresa(nombre=empresa_nombre, ruc=empresa_ruc, direccion=empresa_dir)
            db.session.add(empresa)
            db.session.commit()
        
        # Actualizar empresa_id en la carga
        carga.empresa_id = empresa.empresa_id
        carga.progreso = 80
        db.session.commit()
        
        # Guardar datos financieros
        guardar_datos_financieros(
            carga_id=carga.carga_id,
            estado_resultados_list=estado_resultados_list,
            estado_situacion_list=estado_situacion_list
        )
        
        # Actualizar estado final
        carga.estado = 'completed'
        carga.progreso = 100
        carga.filas_procesadas = total_filas
        carga.fecha_procesamiento = datetime.now()
        db.session.commit()
        
        return {
            'message': 'Archivo procesado correctamente',
            'carga_id': carga.carga_id,
            'hojas_detectadas': carga.hojas_detectadas,
            'filas_procesadas': total_filas,
            'empresa_id': empresa.empresa_id,
            'empresa': {
                'nombre': empresa.nombre,
                'ruc': empresa.ruc
            },
            # ── Resumen de Calidad (HU-04) ──
            'calidad': {
                'tipo_plantilla': tipo_plantilla,
                'total_hojas': len(carga.hojas_detectadas),
                'cuentas_estado_situacion': len(estado_situacion_list),
                'cuentas_estado_resultados': len(estado_resultados_list),
                'filas_nulas_corregidas': filas_nulas_corregidas,
                'warnings': warnings_calidad,
            }
        }, 200
        
    except Exception as e:
        # Actualizar estado de error
        if carga:
            carga.estado = 'error'
            carga.errores = [str(e)]
            db.session.commit()
        return {'error': 'Error al procesar archivo', 'detalle': str(e)}, 500
