# Este blueprint se mantiene registrado para no romper la configuracion.
# Las rutas de notificaciones ahora estan en extra_routes.py / notificacion_controller.py
from flask import Blueprint

notificaciones_bp = Blueprint('notificaciones_legacy', __name__)
