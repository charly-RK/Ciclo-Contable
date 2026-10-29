import re
import secrets
from datetime import datetime, timedelta
from flask import request, jsonify, redirect, url_for, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, get_jwt
from flask_dance.contrib.google import google
from flask_mail import Message

from app.extensions import db, mail
from app.models import UsuarioApp, RolUsuario, Sesion


def validar_password(password):
    """Valida que la contraseña tenga mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial"""
    if len(password) < 8:
        return "La contraseña debe tener al menos 8 caracteres"
    if not re.search(r'[A-Z]', password):
        return "La contraseña debe contener al menos una letra mayúscula"
    if not re.search(r'[a-z]', password):
        return "La contraseña debe contener al menos una letra minúscula"
    if not re.search(r'[0-9]', password):
        return "La contraseña debe contener al menos un número"
    if not re.search(r'[\W_]', password):  
        return "La contraseña debe contener al menos un carácter especial"
    return None


def validar_email(email):
    """Valida el formato del email"""
    pattern = r'^[\w\.-]+@[\w\.-]+\.\w+$'
    return re.match(pattern, email)


def obtener_info_request():
    """Obtiene información del request (IP, user agent, etc.)"""
    ip_address = request.headers.get('X-Forwarded-For', request.remote_addr)
    user_agent = request.headers.get('User-Agent', '')
    
    # Detectar tipo de dispositivo básico
    dispositivo = 'Desconocido'
    if 'Mobile' in user_agent:
        dispositivo = 'Móvil'
    elif 'Tablet' in user_agent:
        dispositivo = 'Tablet'
    else:
        dispositivo = 'Escritorio'
    
    return {
        'ip_address': ip_address,
        'user_agent': user_agent,
        'dispositivo': dispositivo
    }


def register():
    data = request.get_json() or {}

    required = ('nombre', 'apellido', 'email', 'password', 'confirm_password')
    
    missing = [f for f in required if f not in data]
    if missing:
        return jsonify(msg=f"Faltan campos: {', '.join(missing)}"), 400

    empty = [f for f in required if not str(data[f]).strip()]
    if empty:
        return jsonify(msg=f"Debe completar todos los campos: {', '.join(empty)}"), 400

    if not validar_email(data['email']):
        return jsonify(msg="Formato de correo es inválido"), 400

    if data['password'] != data['confirm_password']:
        return jsonify(msg="Las contraseñas no coinciden"), 400

    password_error = validar_password(data['password'])
    if password_error:
        return jsonify(msg=password_error), 400

    if UsuarioApp.query.filter_by(email=data['email']).first():
        return jsonify(msg="Correo ya registrado"), 409

    # Asignar rol "Usuario" por defecto
    rol = RolUsuario.query.filter_by(nombre='Usuario').first()
    if not rol:
        return jsonify(msg="Rol 'Usuario' no encontrado en la base de datos"), 500

    pw_hash = generate_password_hash(data['password'])
    user = UsuarioApp(
        cedula=data.get('cedula', None),  
        nombre=data['nombre'].strip(),
        apellido=data['apellido'].strip(),
        telefono=data.get('telefono', None),
        email=data['email'].strip().lower(),
        contrasena_hash=pw_hash,
        rol_id=rol.rol_id,
        activo=True,
        intentos_fallidos=0
    )

    db.session.add(user)
    db.session.commit()

    return jsonify(msg="Usuario registrado exitosamente"), 201


def login():
    data = request.get_json() or {}
    if not data.get('email') or not data.get('password'):
        return jsonify(msg="Todos los campos son obligatorios"), 400

    user = UsuarioApp.query.filter_by(email=data['email'].lower()).first()
    if not user:
        return jsonify(msg="Credenciales inválidas"), 401

    # Verificar si el usuario está activo
    if not user.activo:
        return jsonify(msg="Cuenta desactivada. Contacte al administrador"), 403

    # Verificar si la cuenta está bloqueada
    if user.bloqueado_hasta and user.bloqueado_hasta > datetime.now():
        tiempo_restante = (user.bloqueado_hasta - datetime.now()).seconds // 60
        return jsonify(msg=f"Cuenta bloqueada. Intente nuevamente en {tiempo_restante} minutos"), 403

    # Verificar contraseña
    if not check_password_hash(user.contrasena_hash, data['password']):
        # Incrementar intentos fallidos
        user.intentos_fallidos += 1
        
        # Bloquear cuenta después de 5 intentos fallidos
        if user.intentos_fallidos >= 5:
            user.bloqueado_hasta = datetime.now() + timedelta(minutes=30)
            db.session.commit()
            return jsonify(msg="Cuenta bloqueada por 30 minutos debido a múltiples intentos fallidos"), 403
        
        db.session.commit()
        intentos_restantes = 5 - user.intentos_fallidos
        return jsonify(msg=f"Credenciales inválidas. Intentos restantes: {intentos_restantes}"), 401

    # Login exitoso: resetear intentos fallidos y actualizar último acceso
    user.intentos_fallidos = 0
    user.bloqueado_hasta = None
    user.ultimo_acceso = datetime.now()
    
    # Crear token JWT
    token = create_access_token(identity=str(user.usuario_id))
    
    # Obtener información del request
    info_request = obtener_info_request()
    
    # Crear sesión
    sesion = Sesion(
        usuario_id=user.usuario_id,
        token_sesion=token,
        ip_address=info_request['ip_address'],
        user_agent=info_request['user_agent'],
        dispositivo=info_request['dispositivo'],
        activa=True
    )
    
    db.session.add(sesion)
    db.session.commit()

    return jsonify(
        access_token=token,
        usuario={
            'usuario_id': user.usuario_id,
            'nombre': user.nombre,
            'apellido': user.apellido,
            'email': user.email,
            'rol': user.rol.nombre
        }
    ), 200


@jwt_required()
def logout():
    """Cierra la sesión actual del usuario"""
    try:
        # Obtener el token actual
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        
        if token:
            # Buscar y cerrar la sesión
            sesion = Sesion.query.filter_by(token_sesion=token, activa=True).first()
            if sesion:
                sesion.activa = False
                sesion.fin_sesion = datetime.now()
                db.session.commit()
        
        return jsonify(msg="Sesión cerrada exitosamente"), 200
    except Exception as e:
        return jsonify(msg=f"Error al cerrar sesión: {str(e)}"), 500


@jwt_required()
def me():
    """Obtiene información del usuario actual"""
    uid = get_jwt_identity()
    user = UsuarioApp.query.get(uid)
    
    if not user:
        return jsonify(msg="Usuario no encontrado"), 404
    
    # Contar sesiones activas
    sesiones_activas = Sesion.query.filter_by(usuario_id=user.usuario_id, activa=True).count()
    
    return jsonify(
        usuario_id=user.usuario_id,
        cedula=user.cedula,
        nombre=user.nombre,
        apellido=user.apellido,
        telefono=user.telefono,
        email=user.email,
        rol=user.rol.nombre,
        foto_perfil=user.foto_perfil,
        activo=user.activo,
        ultimo_acceso=user.ultimo_acceso.isoformat() if user.ultimo_acceso else None,
        creado_en=user.creado_en.isoformat(),
        sesiones_activas=sesiones_activas
    ), 200


def google_login_callback():
    """Callback para login con Google OAuth"""
    if not google.authorized:
        return redirect(url_for("google.login"))

    resp = google.get("/oauth2/v2/userinfo")
    if not resp.ok:
        return jsonify(msg="Error al obtener los datos de Google"), 500

    data = resp.json()
    email = data["email"].lower()
    nombre = data.get("given_name", "")
    apellido = data.get("family_name", "")

    user = UsuarioApp.query.filter_by(email=email).first()
    if not user:
        # Crear usuario con rol "Usuario" por defecto
        rol = RolUsuario.query.filter_by(nombre='Usuario').first()
        if not rol:
            return jsonify(msg="Rol Usuario no encontrado"), 500

        user = UsuarioApp(
            cedula=None,
            nombre=nombre,
            apellido=apellido,
            telefono=None,
            email=email,
            contrasena_hash="",  # No se usa en login con Google
            rol_id=rol.rol_id,
            activo=True,
            intentos_fallidos=0
        )
        db.session.add(user)
        db.session.commit()

    # Actualizar último acceso
    user.ultimo_acceso = datetime.now()
    db.session.commit()

    # Crear token y sesión
    token = create_access_token(identity=str(user.usuario_id))
    
    info_request = obtener_info_request()
    sesion = Sesion(
        usuario_id=user.usuario_id,
        token_sesion=token,
        ip_address=info_request['ip_address'],
        user_agent=info_request['user_agent'],
        dispositivo=info_request['dispositivo'],
        activa=True
    )
    db.session.add(sesion)
    db.session.commit()

    return redirect(f"/login-success?token={token}")


def recuperar_password():
    """Envía email para recuperación de contraseña"""
    data = request.get_json()
    email = data.get('email', '').lower()

    if not email:
        return jsonify(msg="Debe ingresar un correo"), 400

    user = UsuarioApp.query.filter_by(email=email).first()
    if not user:
        # Por seguridad, no revelar si el email existe o no
        return jsonify(msg="Si el correo existe, recibirá un enlace de recuperación"), 200

    token = secrets.token_urlsafe(32)
    expiracion = datetime.now() + timedelta(hours=1)

    user.token_recuperacion = token
    user.token_recuperacion_expira = expiracion
    db.session.commit()

    import os
    frontend_url = os.environ.get('FRONTEND_URL') or request.headers.get('Origin') or 'http://localhost:8080'
    frontend_url = frontend_url.rstrip('/')
    enlace = f"{frontend_url}/reset-password?token={token}"

    from app.utils.correo import enviar_correo

    asunto = "Recuperación de contraseña - Ciclo Contable"
    
    # Template HTML profesional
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
            .button {{ display: inline-block; padding: 12px 24px; background-color: #007bff; color: #ffffff !important; text-decoration: none; border-radius: 4px; font-weight: bold; margin: 20px 0; }}
            .button:hover {{ background-color: #0056b3; }}
            .footer {{ margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; font-size: 12px; color: #666; text-align: center; }}
            .note {{ background-color: #f8f9fa; padding: 15px; border-radius: 4px; margin-top: 20px; font-size: 14px; color: #555; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Ciclo Contable</h1>
            </div>
            <div class="content">
                <p>Hola <strong>{user.nombre}</strong>,</p>
                <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta en Ciclo Contable.</p>
                <p>Para continuar con el proceso, por favor haz clic en el siguiente botón:</p>
                
                <div style="text-align: center;">
                    <a href="{enlace}" class="button">Restablecer Contraseña</a>
                </div>
                
                <div class="note">
                    <p><strong>Importante:</strong> Este enlace es válido solo por 1 hora.</p>
                    <p>Si no solicitaste este cambio, puedes ignorar este correo de forma segura. Tu contraseña no cambiará hasta que accedas al enlace y crees una nueva.</p>
                </div>
                
                <p>Si tienes problemas con el botón, copia y pega el siguiente enlace en tu navegador:</p>
                <p style="word-break: break-all; color: #007bff; font-size: 13px;">{enlace}</p>
            </div>
            <div class="footer">
                <p>&copy; {datetime.now().year} Ciclo Contable. Todos los derechos reservados.</p>
                <p>Este es un correo automático, por favor no respondas a este mensaje.</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    # Versión texto plano para clientes que no soportan HTML
    body_content = f"""
Hola {user.nombre},

Hemos recibido una solicitud para restablecer tu contraseña en Ciclo Contable.

Para continuar, visita el siguiente enlace (válido por 1 hora):
{enlace}

Si no solicitaste esto, ignora este mensaje.

Saludos,
Equipo Ciclo Contable
"""
    try:
        enviar_correo(asunto, email, html_content, body_content)
    except Exception as e:
        return jsonify(msg=f"Error al enviar el correo: {str(e)}"), 500

    return jsonify(msg="Correo de recuperación enviado"), 200


def reset_password():
    """Restablece la contraseña usando el token"""
    data = request.get_json()
    token = data.get('token')
    nueva_pass = data.get('nueva_password')
    confirmar_pass = data.get('confirmar_password')

    if not token or not nueva_pass or not confirmar_pass:
        return jsonify(msg="Faltan campos obligatorios"), 400

    if nueva_pass != confirmar_pass:
        return jsonify(msg="Las contraseñas no coinciden"), 400

    password_error = validar_password(nueva_pass)
    if password_error:
        return jsonify(msg=password_error), 400

    user = UsuarioApp.query.filter_by(token_recuperacion=token).first()
    if not user:
        return jsonify(msg="Token inválido o ya usado"), 400

    if user.token_recuperacion_expira < datetime.now():
        return jsonify(msg="El token ha expirado"), 400

    user.contrasena_hash = generate_password_hash(nueva_pass)
    user.token_recuperacion = None
    user.token_recuperacion_expira = None
    user.intentos_fallidos = 0  # Resetear intentos fallidos
    user.bloqueado_hasta = None  # Desbloquear cuenta

    db.session.commit()

    return jsonify(msg="Contraseña actualizada exitosamente"), 200


def activar_cuenta():
    """Activa una cuenta nueva usando el token y define la contraseña"""
    data = request.get_json() or {}
    token = data.get('token')
    nueva_pass = data.get('password')
    confirmar_pass = data.get('confirm_password')

    if not token or not nueva_pass or not confirmar_pass:
        return jsonify(msg="Faltan campos obligatorios"), 400

    if nueva_pass != confirmar_pass:
        return jsonify(msg="Las contraseñas no coinciden"), 400

    password_error = validar_password(nueva_pass)
    if password_error:
        return jsonify(msg=password_error), 400

    user = UsuarioApp.query.filter_by(token_recuperacion=token).first()
    if not user:
        return jsonify(msg="Token inválido o cuenta ya activada"), 400

    if user.token_recuperacion_expira and user.token_recuperacion_expira < datetime.now():
        return jsonify(msg="El enlace de activación ha expirado. Por favor contacte al administrador."), 400

    user.contrasena_hash = generate_password_hash(nueva_pass)
    user.token_recuperacion = None
    user.token_recuperacion_expira = None
    user.activo = True
    user.intentos_fallidos = 0
    user.bloqueado_hasta = None

    db.session.commit()

    return jsonify(msg="Cuenta activada exitosamente. Ahora puede iniciar sesión."), 200


def debug_mail():
    """Endpoint para depurar la configuración y el envío de correo en producción"""
    from app.utils.correo import enviar_correo
    import traceback
    import os
    
    config_info = {
        "GMAIL_CLIENT_ID_SET": bool(os.environ.get('GMAIL_CLIENT_ID')),
        "GMAIL_REFRESH_TOKEN_SET": bool(os.environ.get('GMAIL_REFRESH_TOKEN')),
        "BREVO_KEY_SET": bool(os.environ.get('BREVO_API_KEY')),
        "MAIL_USERNAME": os.environ.get('MAIL_USERNAME', 'soporte.auditoriacc@gmail.com')
    }
    
    try:
        ok = enviar_correo(
            "Test Debug - Ciclo Contable",
            "soporte.auditoriacc@gmail.com",
            "<p>Prueba de depuración de envío de correo vía Gmail REST API.</p>",
            "Prueba de depuración de envío de correo vía Gmail REST API."
        )
        if ok:
            config_info["status"] = "Success"
            config_info["message"] = "Correo enviado exitosamente vía Gmail REST API"
        else:
            config_info["status"] = "Failed"
            config_info["message"] = "No se pudo enviar el correo, revisa los logs."
    except Exception as e:
        config_info["status"] = "Error"
        config_info["error"] = str(e)
        config_info["traceback"] = traceback.format_exc()
        
    response = jsonify(config_info)
    response.headers.add("Access-Control-Allow-Origin", "*")
    return response, 200
