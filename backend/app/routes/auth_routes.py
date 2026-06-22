from flask import Blueprint
from app.controllers.auth_controller import (
    register, login, logout, me, google_login_callback,
    recuperar_password, reset_password, activar_cuenta, debug_mail
)

auth_bp = Blueprint('auth', __name__)

# Rutas de autenticación
auth_bp.add_url_rule('/register', 'register', register, methods=['POST'])
auth_bp.add_url_rule('/login', 'login', login, methods=['POST'])
auth_bp.add_url_rule('/logout', 'logout', logout, methods=['POST'])
auth_bp.add_url_rule('/me', 'me', me, methods=['GET'])
auth_bp.add_url_rule('/recuperar-password', 'recuperar_password', recuperar_password, methods=['POST'])
auth_bp.add_url_rule('/reset-password', 'reset_password', reset_password, methods=['POST'])
auth_bp.add_url_rule('/activar', 'activar_cuenta', activar_cuenta, methods=['POST'])
auth_bp.add_url_rule('/debug-mail', 'debug_mail', debug_mail, methods=['GET'])

# Ruta de Google OAuth
auth_bp.add_url_rule(
    '/login/google/authorized', 
    'google_login_callback', 
    google_login_callback
)

