from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash
from flask_mail import Message
from app.extensions import db, mail
from app.models import UsuarioApp, RolUsuario, Sesion
import re
import secrets
import uuid
from datetime import datetime, timedelta


@jwt_required()
def listar_usuarios():
    """Lista todos los usuarios con filtros opcionales y paginación"""
    # Parámetros de consulta
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    rol_filtro = request.args.get('rol', None)
    activo_filtro = request.args.get('activo', None)
    busqueda = request.args.get('busqueda', None)
    
    # Query base
    query = UsuarioApp.query
    
    # Aplicar filtros
    if rol_filtro:
        rol = RolUsuario.query.filter_by(nombre=rol_filtro).first()
        if rol:
            query = query.filter_by(rol_id=rol.rol_id)
    
    if activo_filtro is not None:
        activo_bool = activo_filtro.lower() == 'true'
        query = query.filter_by(activo=activo_bool)
    
    if busqueda:
        busqueda_pattern = f"%{busqueda}%"
        query = query.filter(
            db.or_(
                UsuarioApp.nombre.ilike(busqueda_pattern),
                UsuarioApp.apellido.ilike(busqueda_pattern),
                UsuarioApp.email.ilike(busqueda_pattern),
                UsuarioApp.cedula.ilike(busqueda_pattern)
            )
        )
    
    # Paginación
    paginacion = query.paginate(page=page, per_page=per_page, error_out=False)
    usuarios = paginacion.items
    
    usuarios_list = []
    for usuario in usuarios:
        # Contar sesiones activas
        sesiones_activas = Sesion.query.filter_by(usuario_id=usuario.usuario_id, activa=True).count()
        
        usuarios_list.append({
            "usuario_id": usuario.usuario_id,
            "nombre": usuario.nombre,
            "apellido": usuario.apellido,
            "telefono": usuario.telefono,
            "cedula": usuario.cedula,
            "email": usuario.email,
            "rol": usuario.rol.nombre,
            "foto_perfil": usuario.foto_perfil,
            "activo": usuario.activo,
            "ultimo_acceso": usuario.ultimo_acceso.isoformat() if usuario.ultimo_acceso else None,
            "creado_en": usuario.creado_en.isoformat(),
            "sesiones_activas": sesiones_activas
        })
    
    return jsonify({
        "usuarios": usuarios_list,
        "total": paginacion.total,
        "pagina_actual": paginacion.page,
        "total_paginas": paginacion.pages,
        "por_pagina": paginacion.per_page
    }), 200


@jwt_required()
def obtener_usuario(usuario_id):
    """Obtiene los detalles de un usuario específico"""
    usuario = UsuarioApp.query.get(usuario_id)
    
    if not usuario:
        return jsonify(msg="Usuario no encontrado"), 404
    
    sesiones_activas = Sesion.query.filter_by(usuario_id=usuario.usuario_id, activa=True).count()
    
    return jsonify({
        "usuario_id": usuario.usuario_id,
        "cedula": usuario.cedula,
        "nombre": usuario.nombre,
        "apellido": usuario.apellido,
        "telefono": usuario.telefono,
        "email": usuario.email,
        "rol": usuario.rol.nombre,
        "rol_id": usuario.rol_id,
        "foto_perfil": usuario.foto_perfil,
        "activo": usuario.activo,
        "ultimo_acceso": usuario.ultimo_acceso.isoformat() if usuario.ultimo_acceso else None,
        "intentos_fallidos": usuario.intentos_fallidos,
        "bloqueado_hasta": usuario.bloqueado_hasta.isoformat() if usuario.bloqueado_hasta else None,
        "creado_en": usuario.creado_en.isoformat(),
        "actualizado_en": usuario.actualizado_en.isoformat() if usuario.actualizado_en else None,
        "sesiones_activas": sesiones_activas
    }), 200


@jwt_required()
def editar_usuario(usuario_id):
    """Edita la información de un usuario"""
    data = request.get_json() or {}
    usuario = UsuarioApp.query.get(usuario_id)

    if not usuario:
        return jsonify(msg="Usuario no encontrado"), 404

    # Actualizar campos permitidos
    if 'nombre' in data and data['nombre'].strip():
        usuario.nombre = data['nombre'].strip()
    
    if 'apellido' in data and data['apellido'].strip():
        usuario.apellido = data['apellido'].strip()
    
    if 'telefono' in data:
        usuario.telefono = data['telefono']
    
    if 'cedula' in data:
        usuario.cedula = data['cedula']
    
    if 'email' in data and data['email'].strip():
        nuevo_email = data['email'].strip().lower()
        # Verificar que el email no esté en uso por otro usuario
        email_existente = UsuarioApp.query.filter_by(email=nuevo_email).first()
        if email_existente and email_existente.usuario_id != usuario_id:
            return jsonify(msg="El correo ya está en uso por otro usuario"), 409
        usuario.email = nuevo_email
    
    if 'foto_perfil' in data:
        usuario.foto_perfil = data['foto_perfil']

    db.session.commit()

    return jsonify(msg="Usuario actualizado exitosamente"), 200


@jwt_required()
def cambiar_estado_usuario(usuario_id):
    """Activa o desactiva un usuario"""
    data = request.get_json() or {}
    usuario = UsuarioApp.query.get(usuario_id)
    
    if not usuario:
        return jsonify(msg="Usuario no encontrado"), 404
    
    # Obtener usuario actual (quien hace la acción)
    uid_actual = get_jwt_identity()
    if str(usuario_id) == str(uid_actual):
        return jsonify(msg="No puedes desactivar tu propia cuenta"), 400
    
    nuevo_estado = data.get('activo')
    if nuevo_estado is None:
        return jsonify(msg="Debe especificar el estado (activo: true/false)"), 400

    # Evitar desactivar al único administrador
    if not nuevo_estado:
        rol_admin = RolUsuario.query.filter_by(nombre='Administrador').first()
        if rol_admin and usuario.rol_id == rol_admin.rol_id:
            admin_count = UsuarioApp.query.filter_by(rol_id=rol_admin.rol_id, activo=True).count()
            if admin_count <= 1:
                return jsonify(msg="No puedes desactivar al único administrador del sistema"), 400
    
    usuario.activo = nuevo_estado
    
    # Si se desactiva, cerrar todas las sesiones activas
    if not nuevo_estado:
        sesiones_activas = Sesion.query.filter_by(usuario_id=usuario_id, activa=True).all()
        for sesion in sesiones_activas:
            sesion.activa = False
            sesion.fin_sesion = db.func.now()
    
    db.session.commit()
    
    estado_texto = "activado" if nuevo_estado else "desactivado"
    return jsonify(msg=f"Usuario {estado_texto} exitosamente"), 200


@jwt_required()
def cambiar_rol_usuario(usuario_id):
    """Cambia el rol de un usuario"""
    data = request.get_json() or {}
    usuario = UsuarioApp.query.get(usuario_id)
    
    if not usuario:
        return jsonify(msg="Usuario no encontrado"), 404
    
    uid_actual = get_jwt_identity()
    if str(usuario_id) == str(uid_actual):
        return jsonify(msg="No puedes cambiar tu propio rol. Pídele a otro administrador que lo haga."), 400

    nuevo_rol_id = data.get('rol_id')
    if not nuevo_rol_id:
        return jsonify(msg="Debe especificar el nuevo rol_id"), 400
    
    # Verificar que el rol existe
    rol = RolUsuario.query.get(nuevo_rol_id)
    if not rol:
        return jsonify(msg="Rol no encontrado"), 404
    
    if not rol.activo:
        return jsonify(msg="El rol seleccionado está inactivo"), 400
        
    # Evitar quitar el rol al único administrador
    rol_admin = RolUsuario.query.filter_by(nombre='Administrador').first()
    if rol_admin and usuario.rol_id == rol_admin.rol_id and int(nuevo_rol_id) != rol_admin.rol_id:
        admin_count = UsuarioApp.query.filter_by(rol_id=rol_admin.rol_id, activo=True).count()
        if admin_count <= 1:
            return jsonify(msg="No puedes quitarle el rol al único administrador del sistema"), 400
    
    usuario.rol_id = nuevo_rol_id
    db.session.commit()
    
    return jsonify(msg=f"Rol cambiado a '{rol.nombre}' exitosamente"), 200


@jwt_required()
def eliminar_usuario(usuario_id):
    """Elimina un usuario (soft delete - desactivar)"""
    usuario = UsuarioApp.query.get(usuario_id)
    
    if not usuario:
        return jsonify(msg="Usuario no encontrado"), 404
    
    # Obtener usuario actual
    uid_actual = get_jwt_identity()
    if str(usuario_id) == str(uid_actual):
        return jsonify(msg="No puedes eliminar tu propia cuenta"), 400
        
    # Evitar eliminar al único administrador
    rol_admin = RolUsuario.query.filter_by(nombre='Administrador').first()
    if rol_admin and usuario.rol_id == rol_admin.rol_id:
        admin_count = UsuarioApp.query.filter_by(rol_id=rol_admin.rol_id, activo=True).count()
        if admin_count <= 1:
            return jsonify(msg="No puedes eliminar al único administrador del sistema"), 400
    
    # Soft delete: desactivar en lugar de eliminar
    usuario.activo = False
    
    # Cerrar todas las sesiones
    sesiones_activas = Sesion.query.filter_by(usuario_id=usuario_id, activa=True).all()
    for sesion in sesiones_activas:
        sesion.activa = False
        sesion.fin_sesion = db.func.now()
    
    db.session.commit()

    return jsonify(msg="Usuario eliminado exitosamente"), 200


@jwt_required()
def obtener_sesiones_usuario(usuario_id):
    """Obtiene las sesiones de un usuario"""
    usuario = UsuarioApp.query.get(usuario_id)
    
    if not usuario:
        return jsonify(msg="Usuario no encontrado"), 404
    
    # Obtener sesiones (últimas 10)
    sesiones = Sesion.query.filter_by(usuario_id=usuario_id).order_by(Sesion.inicio_sesion.desc()).limit(10).all()
    
    sesiones_list = []
    for sesion in sesiones:
        sesiones_list.append({
            "sesion_id": sesion.sesion_id,
            "ip_address": sesion.ip_address,
            "dispositivo": sesion.dispositivo,
            "inicio_sesion": sesion.inicio_sesion.isoformat(),
            "ultima_actividad": sesion.ultima_actividad.isoformat() if sesion.ultima_actividad else None,
            "fin_sesion": sesion.fin_sesion.isoformat() if sesion.fin_sesion else None,
            "activa": sesion.activa
        })
    
    return jsonify(sesiones=sesiones_list), 200


@jwt_required()
def listar_roles():
    """Lista todos los roles del sistema, y siempra los roles solicitados si no existen"""
    roles_requeridos = [
        {"nombre": "Administrador", "descripcion": "Acceso completo al sistema"},
        {"nombre": "Gerente", "descripcion": "Supervisión y toma de decisiones"},
        {"nombre": "Analista Financiero", "descripcion": "Análisis de datos y reportes"},
        {"nombre": "Auditor", "descripcion": "Análisis y revisión de estados financieros"},
        {"nombre": "Contadora", "descripcion": "Encargada de los registros contables"}
    ]
    
    roles_existentes = {r.nombre: r for r in RolUsuario.query.all()}
    
    # Sembrar roles faltantes
    roles_agregados = False
    for req in roles_requeridos:
        if req["nombre"] not in roles_existentes:
            nuevo_rol = RolUsuario()
            nuevo_rol.nombre = req["nombre"]
            nuevo_rol.descripcion = req["descripcion"]
            db.session.add(nuevo_rol)
            roles_agregados = True
            
    if roles_agregados:
        db.session.commit()
    
    roles = RolUsuario.query.all()
    roles_list = []
    for rol in roles:
        roles_list.append({
            "rol_id": rol.rol_id,
            "nombre": rol.nombre,
            "descripcion": rol.descripcion,
            "activo": rol.activo
        })
        
    return jsonify(roles=roles_list), 200


@jwt_required()
def crear_usuario_admin():
    """Crea un usuario desde la vista de administrador y envía correo de activación"""
    data = request.get_json() or {}
    
    required = ('nombre', 'apellido', 'email', 'rol_id')
    missing = [f for f in required if not data.get(f)]
    if missing:
        return jsonify(msg=f"Faltan campos obligatorios: {', '.join(missing)}"), 400

    email = data['email'].strip().lower()
    
    # Validar email
    pattern = r'^[\w\.-]+@[\w\.-]+\.\w+$'
    if not re.match(pattern, email):
        return jsonify(msg="Formato de correo inválido"), 400

    # Comprobar si existe el usuario
    if UsuarioApp.query.filter_by(email=email).first():
        return jsonify(msg="El correo ya se encuentra registrado"), 409

    # Validar que el rol existe
    rol = RolUsuario.query.get(data['rol_id'])
    if not rol:
        return jsonify(msg="Rol no válido"), 400

    # Generar un hash temporal y token de activación
    pw_hash = generate_password_hash(str(uuid.uuid4()))
    token_activacion = secrets.token_urlsafe(32)
    
    nuevo_usuario = UsuarioApp()
    nuevo_usuario.nombre = data['nombre'].strip()
    nuevo_usuario.apellido = data['apellido'].strip()
    nuevo_usuario.email = email
    nuevo_usuario.contrasena_hash = pw_hash
    nuevo_usuario.rol_id = rol.rol_id
    nuevo_usuario.activo = False
    nuevo_usuario.intentos_fallidos = 0
    nuevo_usuario.token_recuperacion = token_activacion
    nuevo_usuario.token_recuperacion_expira = datetime.now() + timedelta(hours=48)

    db.session.add(nuevo_usuario)
    db.session.commit()
    
    # Enviar correo de activación
    try:
        import os
        frontend_url = os.environ.get('FRONTEND_URL') or request.headers.get('Origin') or 'http://localhost:8080'
        frontend_url = frontend_url.rstrip('/')
        enlace = f"{frontend_url}/activar?token={token_activacion}"
        
        from app.utils.correo import enviar_correo
        asunto = "Activación de Cuenta - Ciclo Contable"
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px; background-color: #ffffff; }}
                .header {{ text-align: center; padding-bottom: 20px; border-bottom: 2px solid #007bff; margin-bottom: 20px; }}
                .header h1 {{ color: #007bff; margin: 0; font-size: 24px; }}
                .content {{ padding: 20px 0; }}
                .btn {{ display: inline-block; padding: 10px 20px; background-color: #007bff; color: #ffffff; text-decoration: none; border-radius: 5px; font-weight: bold; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Ciclo Contable</h1>
                </div>
                <div class="content">
                    <p>Hola <strong>{nuevo_usuario.nombre} {nuevo_usuario.apellido}</strong>,</p>
                    <p>¡Bienvenido al sistema Ciclo Contable!</p>
                    <p>Un administrador ha creado una cuenta para ti. Se te ha asignado el rol de <strong>{rol.nombre}</strong>.</p>
                    <p>Para activar tu cuenta y definir tu contraseña, haz clic en el siguiente enlace:</p>
                    <p style="text-align: center; margin: 30px 0;">
                        <a href="{enlace}" style="display: inline-block; padding: 10px 20px; background-color: #007bff; color: #ffffff !important; text-decoration: none; border-radius: 5px; font-weight: bold; border: 1px solid #007bff;">Activar mi cuenta</a>
                    </p>
                    <p>Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
                    <p><a href="{enlace}">{enlace}</a></p>
                    <p>Este enlace expirará en 48 horas.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        body_content = f"""Hola {nuevo_usuario.nombre} {nuevo_usuario.apellido},
¡Bienvenido al sistema Ciclo Contable!
Un administrador ha creado una cuenta para ti. 
Para activar tu cuenta y definir tu contraseña, ingresa al siguiente enlace:
{enlace}

Este enlace expirará en 48 horas.
"""
        enviar_correo(asunto, email, html_content, body_content)
    except Exception as e:
        print(f"No se pudo enviar el correo: {e}")

    return jsonify(msg="Usuario creado exitosamente. Se ha enviado un correo de activación.", usuario_id=nuevo_usuario.usuario_id), 201


@jwt_required()
def reenviar_activacion(usuario_id):
    """Reenvía el enlace de activación a un usuario que aún no ha activado su cuenta"""
    usuario = UsuarioApp.query.get(usuario_id)
    if not usuario:
        return jsonify(msg="Usuario no encontrado"), 404
        
    if usuario.activo:
        return jsonify(msg="El usuario ya se encuentra activo. Si olvidó su contraseña, indíquele que use la opción de recuperar contraseña."), 400
        
    token_activacion = secrets.token_urlsafe(32)
    usuario.token_recuperacion = token_activacion
    usuario.token_recuperacion_expira = datetime.now() + timedelta(hours=48)
    
    db.session.commit()
    
    # Enviar correo de activación
    try:
        import os
        frontend_url = os.environ.get('FRONTEND_URL') or request.headers.get('Origin') or 'http://localhost:8080'
        frontend_url = frontend_url.rstrip('/')
        enlace = f"{frontend_url}/activar?token={token_activacion}"
        
        from app.utils.correo import enviar_correo
        asunto = "Nuevo Enlace de Activación - Ciclo Contable"
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px; background-color: #ffffff; }}
                .header {{ text-align: center; padding-bottom: 20px; border-bottom: 2px solid #007bff; margin-bottom: 20px; }}
                .header h1 {{ color: #007bff; margin: 0; font-size: 24px; }}
                .content {{ padding: 20px 0; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Ciclo Contable</h1>
                </div>
                <div class="content">
                    <p>Hola <strong>{usuario.nombre} {usuario.apellido}</strong>,</p>
                    <p>Se ha generado un nuevo enlace para que actives tu cuenta en el sistema Ciclo Contable.</p>
                    <p>Para activar tu cuenta y definir tu contraseña, haz clic en el siguiente enlace:</p>
                    <p style="text-align: center; margin: 30px 0;">
                        <a href="{enlace}" style="display: inline-block; padding: 10px 20px; background-color: #007bff; color: #ffffff !important; text-decoration: none; border-radius: 5px; font-weight: bold; border: 1px solid #007bff;">Activar mi cuenta</a>
                    </p>
                    <p>Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
                    <p><a href="{enlace}">{enlace}</a></p>
                    <p>Este enlace expirará en 48 horas.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        body_content = f"""Hola {usuario.nombre} {usuario.apellido},
Se ha generado un nuevo enlace para que actives tu cuenta en el sistema Ciclo Contable.
Para activar tu cuenta y definir tu contraseña, ingresa al siguiente enlace:
{enlace}

Este enlace expirará en 48 horas.
"""
        enviar_correo(asunto, usuario.email, html_content, body_content)
        return jsonify(msg="Enlace de activación reenviado exitosamente"), 200
    except Exception as e:
        print(f"No se pudo enviar el correo: {e}")
        return jsonify(msg=f"El enlace se generó pero hubo un error al enviar el correo: {str(e)}"), 500


@jwt_required()
def obtener_perfil_completo():
    try:
        usuario_id = get_jwt_identity()
        try:
            usuario_id = int(usuario_id) if usuario_id is not None else None
        except (ValueError, TypeError):
            pass
        usuario = UsuarioApp.query.get(usuario_id)
        
        if not usuario:
            return jsonify(msg="Usuario no encontrado"), 404
            
        from app.models import ResultadoFraude, Notificacion, Reporte, CargaFinanciera
        from sqlalchemy import desc
        
        # Estadísticas
        analisis_completados = ResultadoFraude.query.filter_by(analizado_por=usuario_id).count()
        alertas_generadas = Notificacion.query.filter_by(usuario_id=usuario_id, tipo_notificacion='alerta_fraude').count()
        reportes_creados = Reporte.query.filter_by(usuario_id=usuario_id).count()
        
        # Limpiar sesiones antiguas (fantasmas) dejando solo la actual
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        Sesion.query.filter_by(usuario_id=usuario_id, activa=True).filter(Sesion.token_sesion != token).update({"activa": False})
        db.session.commit()
        
        sesiones_activas = Sesion.query.filter_by(usuario_id=usuario_id, activa=True).count()
        
        # Historial de Actividad Combinado
        actividades = []
        
        # 1. Análisis
        analisis = ResultadoFraude.query.filter_by(analizado_por=usuario_id).order_by(desc(ResultadoFraude.analizado_en)).limit(20).all()
        for a in analisis:
            carga = CargaFinanciera.query.get(a.carga_id)
            empresa_nombre = carga.empresa.nombre if carga and carga.empresa else 'Desconocida'
            actividades.append({
                "id": f"analisis_{a.resultado_id}",
                "type": "analysis",
                "title": "Análisis completado",
                "description": f"Evaluación de fraude para {empresa_nombre}",
                "timestamp": a.analizado_en,
                "color": "text-green-600",
                "bgColor": "bg-green-500",
                "icon_name": "CheckCircle"
            })
            
        # 2. Alertas
        alertas = Notificacion.query.filter_by(usuario_id=usuario_id, tipo_notificacion='alerta_fraude').order_by(desc(Notificacion.creado_en)).limit(20).all()
        for n in alertas:
            actividades.append({
                "id": f"alerta_{n.notificacion_id}",
                "type": "alert",
                "title": "Alerta generada",
                "description": n.titulo,
                "timestamp": n.creado_en,
                "color": "text-orange-600",
                "bgColor": "bg-orange-500",
                "icon_name": "AlertTriangle"
            })
            
        # 3. Reportes
        reportes = Reporte.query.filter_by(usuario_id=usuario_id).order_by(desc(Reporte.generado_en)).limit(20).all()
        for r in reportes:
            actividades.append({
                "id": f"reporte_{r.reporte_id}",
                "type": "report",
                "title": "Reporte creado",
                "description": f"Reporte {r.tipo_reporte} ({r.formato})",
                "timestamp": r.generado_en,
                "color": "text-blue-600",
                "bgColor": "bg-blue-500",
                "icon_name": "FileText"
            })
            
        # 4. Cargas
        cargas = CargaFinanciera.query.filter_by(usuario_id=usuario_id).order_by(desc(CargaFinanciera.fecha_carga)).limit(20).all()
        for c in cargas:
            actividades.append({
                "id": f"carga_{c.carga_id}",
                "type": "upload",
                "title": "Documento cargado",
                "description": f"Archivo {c.nombre_archivo}",
                "timestamp": c.fecha_carga,
                "color": "text-indigo-600",
                "bgColor": "bg-indigo-500",
                "icon_name": "Upload"
            })

        # Ordenar todo por fecha descendente
        actividades.sort(key=lambda x: x["timestamp"], reverse=True)
        
        # Agrupar por fecha (YYYY-MM-DD)
        actividades_agrupadas = {}
        for act in actividades[:30]: # Limitar a las 30 actividades más recientes
            fecha_str = act["timestamp"].strftime("%Y-%m-%d")
            hora_str = act["timestamp"].strftime("%H:%M")
            act["time_str"] = hora_str
            del act["timestamp"] # No se puede serializar a JSON si es datetime, usamos time_str
            
            if fecha_str not in actividades_agrupadas:
                actividades_agrupadas[fecha_str] = []
            actividades_agrupadas[fecha_str].append(act)

        return jsonify({
            "cuenta": {
                "usuario_id": usuario.usuario_id,
                "cedula": usuario.cedula,
                "nombre": usuario.nombre,
                "apellido": usuario.apellido,
                "email": usuario.email,
                "rol": usuario.rol.nombre,
                "activo": usuario.activo,
                "ultimo_acceso": usuario.ultimo_acceso.isoformat() if usuario.ultimo_acceso else None,
                "creado_en": usuario.creado_en.isoformat(),
                "sesiones_activas": sesiones_activas
            },
            "estadisticas": {
                "analisis_completados": analisis_completados,
                "alertas_generadas": alertas_generadas,
                "reportes_creados": reportes_creados
            },
            "actividades": actividades_agrupadas
        }), 200

    except Exception as e:
        return jsonify(msg=f"Error al cargar perfil: {str(e)}"), 500
