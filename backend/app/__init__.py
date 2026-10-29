# backend/app/__init__.py
from flask import Flask
from flask_cors import CORS
from flask_dance.contrib.google import make_google_blueprint
import os

from app.extensions import db, jwt, mail 


def create_app(config_class):

    app = Flask(__name__, instance_relative_config=False)
    app.config.from_object(config_class)

    CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

    # Recuperación de Contraseña Config
    app.config['MAIL_SERVER'] = os.environ.get('MAIL_SERVER', 'smtp.gmail.com')
    app.config['MAIL_PORT'] = int(os.environ.get('MAIL_PORT', 587))
    app.config['MAIL_USE_TLS'] = os.environ.get('MAIL_USE_TLS', 'True').lower() == 'true'
    app.config['MAIL_USE_SSL'] = os.environ.get('MAIL_USE_SSL', 'False').lower() == 'true'
    app.config['MAIL_USERNAME'] = os.environ.get('MAIL_USERNAME', 'soporte.auditoriacc@gmail.com')
    app.config['MAIL_PASSWORD'] = os.environ.get('MAIL_PASSWORD', 'hqou ykts olqn wvit')
    app.config['MAIL_DEFAULT_SENDER'] = os.environ.get('MAIL_DEFAULT_SENDER', 'soporte.auditoriacc@gmail.com')

    db.init_app(app)
    jwt.init_app(app)
    mail.init_app(app)

    # Registrar blueprints desde routes/
    from app.routes.auth_routes import auth_bp
    app.register_blueprint(auth_bp, url_prefix='/auth')

    from app.routes.usuario_routes import usuario_bp
    app.register_blueprint(usuario_bp, url_prefix='/usuario')

    from app.routes.carga_routes import upload_bp
    app.register_blueprint(upload_bp)
    
    from app.routes.empresa_routes import empresa_bp
    app.register_blueprint(empresa_bp)

    from app.routes.finanzas_routes import finanzas_bp, estadisticas_bp
    app.register_blueprint(finanzas_bp)
    app.register_blueprint(estadisticas_bp)
    
    from app.routes.dashboard_routes import dashboard_bp
    app.register_blueprint(dashboard_bp)

    from app.routes.notificaciones_routes import notificaciones_bp
    app.register_blueprint(notificaciones_bp)
    
    from app.routes.analisis_routes import analisis_bp
    app.register_blueprint(analisis_bp)

    from app.routes.extra_routes import extra_bp
    app.register_blueprint(extra_bp)

    from app.routes.periodo_routes import periodo_bp
    app.register_blueprint(periodo_bp)


    app.secret_key = os.environ.get("SECRET_KEY", "dev-secret")

    # Google OAuth
    google_bp = make_google_blueprint(
        client_id=os.environ.get("GOOGLE_OAUTH_CLIENT_ID"),
        client_secret=os.environ.get("GOOGLE_OAUTH_CLIENT_SECRET"),
        scope=["profile", "email"],
        redirect_to="auth.google_login_callback" 
    )
    app.register_blueprint(google_bp, url_prefix="/login")

    

    # Manejador global de excepciones para evitar filtración de errores de base de datos/SQL
    @app.errorhandler(500)
    def internal_error(e):
        import logging
        logging.error(f"Error 500 no controlado: {e}")
        return {"error": "Ocurrió un inconveniente al procesar la solicitud en el servidor. Por favor, intente nuevamente."}, 500

    @app.errorhandler(Exception)
    def unhandled_exception(e):
        import logging
        logging.error(f"Excepción general no controlada: {e}")
        from werkzeug.exceptions import HTTPException
        if isinstance(e, HTTPException):
            return {"error": e.description or "Error en la solicitud."}, e.code
        return {"error": "No se pudo completar la operación en este momento. Inténtelo más tarde."}, 500

    # Ruta de comprobación
    @app.route('/')
    @app.route('/usuario/')
    def index():
        return 'API Flask (Auth) corriendo', 200

    return app