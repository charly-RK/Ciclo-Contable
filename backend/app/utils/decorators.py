from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.models import UsuarioApp

def role_required(*allowed_roles):
    """
    Decorador para proteger endpoints basado en los roles del usuario.
    Debe usarse en conjunto (debajo) del decorador @jwt_required() de Flask-JWT-Extended.
    """
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            # Nos aseguramos de que haya un token válido
            verify_jwt_in_request()
            
            # Obtenemos la identidad
            usuario_id = get_jwt_identity()
            usuario = UsuarioApp.query.get(usuario_id)
            
            if not usuario:
                return jsonify(msg="Usuario no encontrado"), 404
                
            if not usuario.activo:
                return jsonify(msg="Su cuenta se encuentra inactiva."), 403
                
            # Validar si el rol del usuario está en la lista de permitidos
            if usuario.rol.nombre not in allowed_roles:
                return jsonify(msg=f"Acceso denegado. Este recurso requiere uno de los siguientes roles: {', '.join(allowed_roles)}"), 403
                
            return fn(*args, **kwargs)
        return decorator
    return wrapper
