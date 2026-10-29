# backend/app/utils/correo.py
import os
import time
import base64
import requests
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
# Token cache en memoria: {'token': str, 'expires_at': float}
_GMAIL_TOKEN_CACHE = {
    'token': None,
    'expires_at': 0
}

def _get_gmail_access_token():
    """
    Obtiene un access token fresco de Google usando el Refresh Token.
    Cachea el token para evitar solicitudes innecesarias.
    """
    global _GMAIL_TOKEN_CACHE
    now = time.time()
    if _GMAIL_TOKEN_CACHE['token'] and now < _GMAIL_TOKEN_CACHE['expires_at'] - 60:
        return _GMAIL_TOKEN_CACHE['token']

    client_id = os.environ.get('GMAIL_CLIENT_ID')
    client_secret = os.environ.get('GMAIL_CLIENT_SECRET')
    refresh_token = os.environ.get('GMAIL_REFRESH_TOKEN')

    if not (client_id and client_secret and refresh_token):
        return None

    try:
        token_url = "https://oauth2.googleapis.com/token"
        data = {
            "client_id": client_id,
            "client_secret": client_secret,
            "refresh_token": refresh_token,
            "grant_type": "refresh_token"
        }
        res = requests.post(token_url, data=data, timeout=10)
        if res.status_code == 200:
            data_json = res.json()
            access_token = data_json.get('access_token')
            expires_in = data_json.get('expires_in', 3600)
            _GMAIL_TOKEN_CACHE['token'] = access_token
            _GMAIL_TOKEN_CACHE['expires_at'] = now + expires_in
            return access_token
        else:
            print(f"[Gmail API] Error al refrescar token ({res.status_code}): {res.text}")
    except Exception as e:
        print(f"[Gmail API] Excepción al solicitar access token: {e}")

    return None

def _enviar_con_gmail_api(asunto, destinatario, html_content, body_content=None):
    """
    Envía correo usando la REST API de Gmail vía HTTPS (puerto 443).
    Totalmente compatible con Render, no usa puertos SMTP bloqueados.
    """
    access_token = _get_gmail_access_token()
    if not access_token:
        return False

    sender_email = os.environ.get('MAIL_USERNAME', 'soporte.auditoriacc@gmail.com')
    dest_str = ", ".join(destinatario) if isinstance(destinatario, list) else str(destinatario)

    message = MIMEMultipart("alternative")
    message["to"] = dest_str
    message["from"] = f"Ciclo Contable <{sender_email}>"
    message["subject"] = asunto

    if body_content:
        message.attach(MIMEText(body_content, "plain", "utf-8"))
    if html_content:
        message.attach(MIMEText(html_content, "html", "utf-8"))

    raw_message = base64.urlsafe_b64encode(message.as_bytes()).decode("utf-8")
    send_url = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    }
    
    resp = requests.post(send_url, json={"raw": raw_message}, headers=headers, timeout=15)
    if resp.status_code in [200, 201, 202]:
        print(f"[Gmail API] Correo enviado exitosamente a {dest_str}")
        return True
    else:
        print(f"[Gmail API] Falló el envío ({resp.status_code}): {resp.text}")
        return False

def enviar_correo(asunto, destinatario, html_content, body_content=None):
    """
    Envía un correo electrónico:
    1. Prioridad: Gmail REST API (HTTPS puerto 443 - no se bloquea en la nube).
    2. Si falla o no está configurado, intenta la API HTTP de Brevo (si existe BREVO_API_KEY).
    3. Si ambos fallan, fallback a SMTP estándar de Flask-Mail.
    """
    # 1. Intentar Gmail REST API
    try:
        if _enviar_con_gmail_api(asunto, destinatario, html_content, body_content):
            return True
    except Exception as e:
        print(f"[Gmail API] Error inesperado: {e}. Intentando alternativas...")

    # 2. Intentar Brevo API
    brevo_key = os.environ.get('BREVO_API_KEY')
    if brevo_key:
        try:
            url = "https://api.brevo.com/v3/smtp/email"
            headers = {
                "accept": "application/json",
                "api-key": brevo_key,
                "content-type": "application/json"
            }
            
            dest_list = [{"email": d} for d in destinatario] if isinstance(destinatario, list) else [{"email": destinatario}]
            payload = {
                "sender": {
                    "name": "Ciclo Contable",
                    "email": os.environ.get('MAIL_USERNAME', 'soporte.auditoriacc@gmail.com')
                },
                "to": dest_list,
                "subject": asunto,
                "htmlContent": html_content
            }
            
            if body_content:
                payload["textContent"] = body_content
                
            response = requests.post(url, json=payload, headers=headers, timeout=10)
            if response.status_code in [200, 201, 202]:
                return True
            else:
                print(f"Brevo API falló con código {response.status_code}: {response.text}. Intentando SMTP...")
        except Exception as e:
            print(f"Error al llamar a Brevo API: {e}. Intentando SMTP...")

    # 3. Fallback a Flask-Mail (SMTP clásico)
    try:
        from flask_mail import Message
        from app.extensions import mail
        dest_recipients = destinatario if isinstance(destinatario, list) else [destinatario]
        mensaje = Message(asunto, recipients=dest_recipients)
        mensaje.html = html_content
        if body_content:
            mensaje.body = body_content
        
        mail.send(mensaje)
        return True
    except Exception as e:
        print(f"[SMTP Fallback] Error enviando correo: {e}")
        return False
