# backend/app/utils/correo.py
import os
import requests
from flask_mail import Message
from app.extensions import mail

def enviar_correo(asunto, destinatario, html_content, body_content=None):
    """
    Envía un correo electrónico.
    Si existe la variable de entorno BREVO_API_KEY, utiliza la API HTTP de Brevo.
    De lo contrario, hace fallback al SMTP estándar de Flask-Mail.
    """
    brevo_key = os.environ.get('BREVO_API_KEY')
    if brevo_key:
        try:
            url = "https://api.brevo.com/v3/smtp/email"
            headers = {
                "accept": "application/json",
                "api-key": brevo_key,
                "content-type": "application/json"
            }
            
            payload = {
                "sender": {
                    "name": "Ciclo Contable",
                    "email": "soporte.auditoriacc@gmail.com"
                },
                "to": [
                    {
                        "email": destinatario
                    }
                ],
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

    # Fallback a Flask-Mail (SMTP clásico)
    mensaje = Message(asunto, recipients=[destinatario])
    mensaje.html = html_content
    if body_content:
        mensaje.body = body_content
    
    mail.send(mensaje)
    return True
