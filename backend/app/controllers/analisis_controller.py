import logging
from flask import jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from app.extensions import db
from app.models import ResultadoFraude, CargaFinanciera, Empresa, RatioFinanciero
from app.utils.modelo_fraude import calcular_ratios_financieros, predecir_fraude, obtener_info_modelo
import json


@jwt_required()
def analizar_carga(carga_id):
    """
    Ejecuta análisis completo de fraude para una carga financiera
    
    1. Calcula ratios financieros
    2. Ejecuta predicción con ML
    3. Guarda resultado en BD
    4. Retorna resultado
    """
    try:
        usuario_id = get_jwt_identity()
        try:
            usuario_id = int(usuario_id) if usuario_id is not None else None
        except (ValueError, TypeError):
            pass
        
        # Verificar que la carga existe
        carga = CargaFinanciera.query.get(carga_id)
        if not carga:
            return {'error': 'Carga no encontrada'}, 404
        
        # Verificar que la carga está completada
        if carga.estado != 'completed':
            return {
                'error': 'La carga debe estar completada para ser analizada',
                'estado_actual': carga.estado
            }, 400
        
        # Calcular ratios financieros
        try:
            ratios = calcular_ratios_financieros(carga_id)
        except Exception as e:
            return {
                'error': 'Error al calcular ratios financieros',
                'detalle': str(e)
            }, 500
        
        # Predecir fraude
        try:
            prediccion = predecir_fraude(ratios)
        except Exception as e:
            return {
                'error': 'Error al ejecutar predicción de fraude',
                'detalle': str(e)
            }, 500
        
        # Guardar resultado en BD
        resultado = ResultadoFraude()
        resultado.carga_id = carga_id
        resultado.analizado_por = usuario_id
        resultado.es_fraude = prediccion['es_fraude']
        resultado.probabilidad_fraude = prediccion['probabilidad_fraude']
        resultado.resultado_texto = prediccion['resultado_texto']
        resultado.liquidez_corriente = ratios.get('liquidez_corriente')
        resultado.margen_neto = ratios.get('margen_neto')
        resultado.nivel_endeudamiento = ratios.get('nivel_endeudamiento')
        resultado.prueba_acida = ratios.get('prueba_acida')
        
        db.session.add(resultado)
        
        # Guardar Ratios Historicos
        for nombre, valor in ratios.items():
            if valor is not None:
                nuevo_ratio = RatioFinanciero()
                nuevo_ratio.carga_id = carga_id
                nuevo_ratio.nombre_ratio = nombre
                nuevo_ratio.valor = valor
                nuevo_ratio.interpretacion = "Calculado automaticamente"
                db.session.add(nuevo_ratio)
        
        db.session.commit()

        # Auto-notificacion si el riesgo es relevante (>= 0.3)
        if prediccion['probabilidad_fraude'] >= 0.3:
            try:
                from app.controllers.notificacion_controller import crear_notificacion_fraude
                empresa_nombre = carga.empresa.nombre if carga.empresa else 'Empresa desconocida'
                
                # Notificar al usuario que ejecuta el analisis
                crear_notificacion_fraude(
                    usuario_id=usuario_id,
                    empresa_nombre=empresa_nombre,
                    probabilidad=prediccion['probabilidad_fraude'],
                    carga_id=carga_id
                )
                
                # Notificar a Gerentes si el riesgo es alto (>= 0.7)
                if prediccion['probabilidad_fraude'] >= 0.7:
                    from app.models.usuario import UsuarioApp, RolUsuario
                    gerentes = UsuarioApp.query.join(RolUsuario).filter(
                        RolUsuario.nombre == 'Gerente'
                    ).all()
                    
                    for gerente in gerentes:
                        if gerente.usuario_id != usuario_id:
                            crear_notificacion_fraude(
                                usuario_id=gerente.usuario_id,
                                empresa_nombre=empresa_nombre,
                                probabilidad=prediccion['probabilidad_fraude'],
                                carga_id=carga_id
                            )
            except Exception as e:
                print(f"Error creando notificacion: {e}")
                pass  # La notificacion es opcional, no debe bloquear el analisis

            # Enviar correo de alerta a directivos y analistas
            try:
                from flask_mail import Message
                from app.extensions import mail
                from app.models.usuario import UsuarioApp, RolUsuario
                
                directivos = UsuarioApp.query.join(RolUsuario).filter(
                    RolUsuario.nombre.ilike('%gerente%') |
                    RolUsuario.nombre.ilike('%administrador%') |
                    RolUsuario.nombre.ilike('%analista%')
                ).all()

                destinatarios = [user.email for user in directivos if user.email]
                
                if destinatarios:
                    usuario_analista = UsuarioApp.query.get(usuario_id)
                    nombre_analista = f"{usuario_analista.nombre} {usuario_analista.apellido}" if usuario_analista else "Sistema"
                    
                    prob_fraude = prediccion['probabilidad_fraude']
                    es_riesgo_alto = prob_fraude >= 0.7
                    
                    color_header = "#dc2626" if es_riesgo_alto else "#d97706"
                    titulo_header = "ALERTA DE ALTO RIESGO / FRAUDE" if es_riesgo_alto else "ALERTA DE RIESGO MEDIO"
                    mensaje_desc = (
                        "Se ha detectado una alta probabilidad de riesgo/fraude en el último análisis procesado. Requiere acción inmediata."
                        if es_riesgo_alto else
                        "La combinación de factores detectada por el modelo predictivo sugiere patrones inusuales que ameritan una revisión documental detallada."
                    )
                    
                    from app.utils.correo import enviar_correo
                    asunto_alerta = f"⚠️ {titulo_header}: {empresa_nombre}"
                    html_alerta = f"""
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                        <div style="background-color: {color_header}; padding: 20px; text-align: center;">
                            <h2 style="color: white; margin: 0;">{titulo_header}</h2>
                        </div>
                        <div style="padding: 30px; background-color: #ffffff;">
                            <p style="font-size: 16px; color: #334155;">{mensaje_desc}</p>
                            
                            <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                                <tr>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold; width: 40%; color: #475569;">Empresa:</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{empresa_nombre}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #475569;">Archivo Analizado:</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{carga.nombre_archivo if carga else 'Desconocido'}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #475569;">Probabilidad de Riesgo:</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; color: {color_header}; font-weight: bold; font-size: 18px;">{(prob_fraude * 100):.1f}%</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #475569;">Analista a cargo:</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{nombre_analista}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #475569;">Fecha de Análisis:</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{datetime.now().strftime('%d/%m/%Y %H:%M')}</td>
                                </tr>
                            </table>
                            
                            <div style="margin-top: 30px; padding: 15px; background-color: #f8fafc; border-left: 4px solid {color_header};">
                                <h3 style="margin-top: 0; color: {color_header}; font-size: 16px;">Indicadores Clave:</h3>
                                <ul style="color: #475569; margin-bottom: 0;">
                                    <li><strong>Liquidez Corriente:</strong> {ratios.get('liquidez_corriente', 'N/A')}</li>
                                    <li><strong>Prueba Ácida:</strong> {ratios.get('prueba_acida', 'N/A')}</li>
                                    <li><strong>Margen Neto:</strong> {ratios.get('margen_neto', 'N/A')}</li>
                                    <li><strong>Nivel Endeudamiento:</strong> {ratios.get('nivel_endeudamiento', 'N/A')}</li>
                                </ul>
                            </div>
                            
                            <p style="margin-top: 30px; font-size: 14px; color: #64748b; text-align: center;">
                                Por favor, inicie sesión en la plataforma para revisar los detalles completos del análisis.
                            </p>
                        </div>
                    </div>
                    """
                    enviar_correo(asunto_alerta, destinatarios, html_alerta)
            except Exception as e:
                print(f"Error enviando correo de alerta: {e}")
                pass

        return {
            'message': 'Analisis completado exitosamente',
            'resultado_id': resultado.resultado_id,
            'carga_id': carga_id,
            'empresa_id': carga.empresa_id,
            'es_fraude': prediccion['es_fraude'],
            'probabilidad_fraude': prediccion['probabilidad_fraude'],
            'resultado_texto': prediccion['resultado_texto'],
            'ratios': ratios,
            'analizado_en': resultado.analizado_en.isoformat(),
            'nombre_archivo': carga.nombre_archivo if carga else 'Desconocido'
        }, 200
        
    except Exception as e:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        print(f"ERROR EN ANALISIS: {str(e)}")
        return {
            'error': 'No se pudo completar el análisis de fraude. Verifique los datos e intente nuevamente.'
        }, 500


@jwt_required()
def obtener_analisis(carga_id):
    """Obtiene el resultado de análisis de una carga"""
    try:
        resultado = ResultadoFraude.query.filter_by(carga_id=carga_id).order_by(
            ResultadoFraude.analizado_en.desc()
        ).first()
        
        if not resultado:
            return {'error': 'No se encontró análisis para esta carga'}, 404
        
        # Obtener información de la carga
        carga = CargaFinanciera.query.get(carga_id)
        
        return {
            'resultado_id': resultado.resultado_id,
            'carga_id': carga_id,
            'empresa_id': carga.empresa_id if carga else None,
            'nombre_empresa': carga.empresa.nombre if carga and carga.empresa else 'Desconocida',
            'nombre_archivo': carga.nombre_archivo if carga else 'Desconocido',
            'es_fraude': resultado.es_fraude,
            'probabilidad_fraude': float(resultado.probabilidad_fraude),
            'resultado_texto': resultado.resultado_texto,
            'ratios': {
                'liquidez_corriente': float(resultado.liquidez_corriente) if resultado.liquidez_corriente else None,
                'prueba_acida': float(resultado.prueba_acida) if resultado.prueba_acida else None,
                'margen_neto': float(resultado.margen_neto) if resultado.margen_neto else None,
                'nivel_endeudamiento': float(resultado.nivel_endeudamiento) if resultado.nivel_endeudamiento else None
            },
            'analizado_en': resultado.analizado_en.isoformat(),
            'analizado_por': resultado.analizado_por
        }, 200
        
    except Exception as e:
        logging.error(f'Error al obtener analisis: {e}')
        return {'error': 'No se pudo obtener el resultado del análisis solicitado.'}, 500


@jwt_required()
def listar_analisis_empresa(empresa_id):
    """Lista todos los análisis de una empresa"""
    try:
        # Obtener todas las cargas de la empresa
        cargas = CargaFinanciera.query.filter_by(empresa_id=empresa_id).all()
        carga_ids = [c.carga_id for c in cargas]
        
        # Obtener análisis de esas cargas
        resultados = ResultadoFraude.query.filter(
            ResultadoFraude.carga_id.in_(carga_ids)
        ).order_by(ResultadoFraude.analizado_en.desc()).all()
        
        analisis_list = []
        for resultado in resultados:
            carga = next((c for c in cargas if c.carga_id == resultado.carga_id), None)
            analisis_list.append({
                'resultado_id': resultado.resultado_id,
                'carga_id': resultado.carga_id,
                'nombre_archivo': carga.nombre_archivo if carga else None,
                'es_fraude': resultado.es_fraude,
                'probabilidad_fraude': float(resultado.probabilidad_fraude),
                'resultado_texto': resultado.resultado_texto,
                'analizado_en': resultado.analizado_en.isoformat()
            })
        
        return {
            'empresa_id': empresa_id,
            'analisis': analisis_list,
            'total': len(analisis_list)
        }, 200
        
    except Exception as e:
        logging.error(f'Error al listar analisis de empresa: {e}')
        return {'error': 'No se pudieron cargar los análisis de la empresa.'}, 500


@jwt_required()
def listar_todos_analisis():
    """Lista todos los análisis de todas las empresas"""
    try:
        # Obtener todos los análisis
        resultados = ResultadoFraude.query.order_by(ResultadoFraude.analizado_en.desc()).all()
        
        analisis_list = []
        for resultado in resultados:
            usuario = CargaFinanciera.query.get(resultado.carga_id).usuario
            carga = CargaFinanciera.query.get(resultado.carga_id)
            empresa = Empresa.query.get(carga.empresa_id) if carga else None
            
            duracion = "N/A"
            if carga and carga.fecha_procesamiento and carga.fecha_carga:
                diff = carga.fecha_procesamiento - carga.fecha_carga
                minutes = int(diff.total_seconds() // 60)
                seconds = int(diff.total_seconds() % 60)
                duracion = f"{minutes}m {seconds}s"

            analisis_list.append({
                'resultado_id': resultado.resultado_id,
                'carga_id': resultado.carga_id,
                'empresa_id': carga.empresa_id if carga else None,
                'nombre_empresa': empresa.nombre if empresa else 'Desconocida',
                'nombre_archivo': carga.nombre_archivo if carga else None,
                'nombre_usuario': f"{usuario.nombre} {usuario.apellido}" if usuario else "Desconocido",
                'duracion': duracion,
                'es_fraude': resultado.es_fraude,
                'probabilidad_fraude': float(resultado.probabilidad_fraude),
                'resultado_texto': resultado.resultado_texto,
                'analizado_en': resultado.analizado_en.isoformat()
            })
        
        return {
            'analisis': analisis_list,
            'total': len(analisis_list)
        }, 200
        
    except Exception as e:
        logging.error(f'Error al listar todos los analisis: {e}')
        return {'error': 'No se pudieron obtener los análisis registrados.'}, 500


def obtener_metricas_modelos():
    """Retorna métricas de comparación de modelos ML"""
    try:
        with open('ml_models/results/metricas_comparacion.json', 'r', encoding='utf-8') as f:
            metricas = json.load(f)
        
        # Obtener info del modelo seleccionado
        info_modelo = obtener_info_modelo()
        
        # Marcar el modelo seleccionado
        for metrica in metricas:
            metrica['seleccionado'] = (metrica['modelo'] == info_modelo.get('modelo_seleccionado', 'random_forest'))
        
        return {
            'modelos': metricas,
            'modelo_seleccionado': info_modelo.get('modelo_seleccionado'),
            'criterio_seleccion': info_modelo.get('criterio_seleccion', {}),
            'razonamiento': info_modelo.get('razonamiento', '')
        }, 200
        
    except Exception as e:
        logging.error(f'Error al obtener metricas: {e}')
        return {'error': 'No se pudieron cargar las métricas del modelo.'}, 500


def obtener_modelo_seleccionado():
    """Retorna información del modelo actualmente en uso"""
    try:
        info = obtener_info_modelo()
        return info, 200
    except Exception as e:
        logging.error(f'Error al obtener modelo: {e}')
        return {'error': 'No se pudo obtener la configuración del modelo de análisis.'}, 500
