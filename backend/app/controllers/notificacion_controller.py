from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from app.extensions import db
from app.models import Notificacion


def _to_int(val):
    try:
        return int(val) if val is not None else None
    except (ValueError, TypeError):
        return val


@jwt_required()
def listar_notificaciones():
    """Lista todas las notificaciones del usuario logueado"""
    try:
        usuario_id = _to_int(get_jwt_identity())
        notificaciones = (
            Notificacion.query
            .filter_by(usuario_id=usuario_id)
            .order_by(Notificacion.creado_en.desc())
            .all()
        )

        def tiempo_relativo(fecha):
            if not fecha:
                return ''
            diff = datetime.now() - fecha
            if diff < timedelta(minutes=1):
                return 'Hace un momento'
            if diff < timedelta(hours=1):
                mins = int(diff.total_seconds() // 60)
                return f'Hace {mins} min'
            if diff < timedelta(days=1):
                horas = int(diff.total_seconds() // 3600)
                return f'Hace {horas} hora{"s" if horas > 1 else ""}'
            if diff < timedelta(days=7):
                dias = diff.days
                return f'Hace {dias} dia{"s" if dias > 1 else ""}'
            return fecha.strftime('%d/%m/%Y')

        return {
            'notificaciones': [
                {
                    'notificacion_id': n.notificacion_id,
                    'tipo_notificacion': n.tipo_notificacion or 'sistema',
                    'categoria': n.categoria,
                    'prioridad': n.prioridad or 'Normal',
                    'titulo': n.titulo,
                    'mensaje': n.mensaje,
                    'leido': n.leido,
                    'relacionado_tipo': n.relacionado_tipo,
                    'relacionado_id': n.relacionado_id,
                    'accion_url': n.accion_url,
                    'creado_en': n.creado_en.isoformat() if n.creado_en else None,
                    'tiempo_relativo': tiempo_relativo(n.creado_en),
                }
                for n in notificaciones
            ],
            'total': len(notificaciones),
            'no_leidas': sum(1 for n in notificaciones if not n.leido),
        }, 200

    except Exception as e:
        import logging
        logging.error(f'Error al listar notificaciones: {e}')
        return {'error': 'No se pudieron cargar las notificaciones.'}, 500


@jwt_required()
def contar_no_leidas():
    """Retorna solo el conteo de notificaciones no leidas"""
    try:
        usuario_id = _to_int(get_jwt_identity())
        count = Notificacion.query.filter_by(usuario_id=usuario_id, leido=False).count()
        return {'no_leidas': count}, 200
    except Exception as e:
        import logging
        logging.error(f'Error al contar no leidas: {e}')
        return {'error': 'No se pudo consultar el contador de notificaciones.'}, 500


@jwt_required()
def marcar_como_leida(notificacion_id):
    """Marca una notificacion como leida"""
    try:
        usuario_id = _to_int(get_jwt_identity())
        notif = Notificacion.query.filter_by(
            notificacion_id=notificacion_id,
            usuario_id=usuario_id
        ).first()

        if not notif:
            return {'error': 'Notificacion no encontrada'}, 404

        notif.leido = True
        notif.fecha_lectura = datetime.now()
        db.session.commit()
        return {'message': 'Marcada como leida'}, 200

    except Exception as e:
        db.session.rollback()
        import logging
        logging.error(f'Error al marcar leida: {e}')
        return {'error': 'No se pudo actualizar la notificación.'}, 500


@jwt_required()
def marcar_todas_leidas():
    """Marca todas las notificaciones del usuario como leidas"""
    try:
        usuario_id = _to_int(get_jwt_identity())
        Notificacion.query.filter_by(usuario_id=usuario_id, leido=False).update({
            'leido': True,
            'fecha_lectura': datetime.now()
        })
        db.session.commit()
        return {'message': 'Todas marcadas como leidas'}, 200

    except Exception as e:
        db.session.rollback()
        import logging
        logging.error(f'Error al marcar todas leidas: {e}')
        return {'error': 'No se pudieron marcar las notificaciones como leídas.'}, 500


@jwt_required()
def eliminar_notificacion(notificacion_id):
    """Elimina una notificacion"""
    try:
        usuario_id = _to_int(get_jwt_identity())
        notif = Notificacion.query.filter_by(
            notificacion_id=notificacion_id,
            usuario_id=usuario_id
        ).first()

        if not notif:
            return {'error': 'Notificacion no encontrada'}, 404

        db.session.delete(notif)
        db.session.commit()
        return {'message': 'Notificacion eliminada'}, 200

    except Exception as e:
        db.session.rollback()
        import logging
        logging.error(f'Error al eliminar notificacion: {e}')
        return {'error': 'No se pudo eliminar la notificación.'}, 500


def crear_notificacion_fraude(usuario_id, empresa_nombre, probabilidad, carga_id):
    """Crea una notificacion automatica cuando se detecta fraude"""
    try:
        from app.models import UsuarioApp, RolUsuario, Notificacion
        
        prob_pct = round(float(probabilidad) * 100, 1)
        # Consideramos riesgo alto >= 70% (0.70) según lo hablado antes
        prioridad = 'Alta' if float(probabilidad) >= 0.70 else 'Normal'

        # 1. Notificar al usuario que hizo el análisis
        notif = Notificacion()
        notif.usuario_id = usuario_id
        notif.tipo_notificacion = 'alerta_fraude'
        notif.categoria = 'Fraude'
        notif.prioridad = prioridad
        notif.titulo = f'Riesgo detectado en {empresa_nombre}'
        notif.mensaje = f'{empresa_nombre} presenta indicadores de riesgo ({prob_pct}%). Se recomienda revision inmediata.'
        notif.relacionado_tipo = 'carga'
        notif.relacionado_id = carga_id
        notif.accion_url = f'/analisis/resultado/{carga_id}'
        notif.leido = False
        db.session.add(notif)

        # 2. Si es riesgo alto, notificar a Admin, Auditor y Gerente
        if prioridad == 'Alta':
            roles_importantes = ['Administrador', 'Auditor', 'Gerente']
            jefes = UsuarioApp.query.join(RolUsuario).filter(RolUsuario.nombre.in_(roles_importantes)).all()
            
            for jefe in jefes:
                # Evitar duplicar si el usuario que hizo el análisis ya es uno de ellos
                if jefe.usuario_id != usuario_id:
                    notif_jefe = Notificacion()
                    notif_jefe.usuario_id = jefe.usuario_id
                    notif_jefe.tipo_notificacion = 'alerta_fraude'
                    notif_jefe.categoria = 'Fraude'
                    notif_jefe.prioridad = prioridad
                    notif_jefe.titulo = f'ALERTA: Riesgo en {empresa_nombre}'
                    notif_jefe.mensaje = f'El sistema detectó un riesgo alto ({prob_pct}%) en {empresa_nombre}. Revisión requerida.'
                    notif_jefe.relacionado_tipo = 'carga'
                    notif_jefe.relacionado_id = carga_id
                    notif_jefe.accion_url = f'/analisis/resultado/{carga_id}'
                    notif_jefe.leido = False
                    db.session.add(notif_jefe)

        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f'Error creando notificacion: {e}')
