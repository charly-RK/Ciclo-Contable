from flask_jwt_extended import get_jwt_identity
from app.extensions import db
from app.models import Notificacion


def obtener_notificaciones():
    usuario_id = get_jwt_identity()
    try:
        usuario_id = int(usuario_id) if usuario_id is not None else None
    except (ValueError, TypeError):
        pass
    notificaciones = Notificacion.query.filter_by(usuario_id=usuario_id).order_by(Notificacion.creado_en.desc()).all()
    return [{
        "id": n.notificacion_id,
        "mensaje": n.mensaje,
        "leido": n.leido,
        "creado_en": n.creado_en.isoformat()
    } for n in notificaciones]


def marcar_leida(notificacion_id):
    usuario_id = get_jwt_identity()
    try:
        usuario_id = int(usuario_id) if usuario_id is not None else None
    except (ValueError, TypeError):
        pass
    noti = Notificacion.query.filter_by(notificacion_id=notificacion_id, usuario_id=usuario_id).first()
    if not noti:
        return {"error": "No encontrada o no autorizada"}, 404
    noti.leido = True
    db.session.commit()
    return {"mensaje": "Marcada como leída"}, 200
