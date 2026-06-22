import datetime
from app.extensions import db
from app.models.usuario import UsuarioApp
from app.models.sesion import Sesion
from app.models.carga_financiera import CargaFinanciera
from app.models.fraude import ResultadoFraude
from app.models.notificacion import Notificacion
from app.models.reporte import Reporte
from sqlalchemy import desc
import logging

def obtener_bitacora():
    try:
        actividades = []
        
        # 1. Sesiones (Login)
        sesiones = Sesion.query.join(UsuarioApp).order_by(desc(Sesion.inicio_sesion)).limit(50).all()
        for s in sesiones:
            actividades.append({
                "id": f"sesion_{s.sesion_id}",
                "user": f"{s.usuario.nombre} {s.usuario.apellido}",
                "userInitials": f"{s.usuario.nombre[0]}{s.usuario.apellido[0]}".upper() if s.usuario.nombre else "U",
                "action": "Inició sesión",
                "target": "",
                "type": "login",
                "date": s.inicio_sesion.strftime("%d %b %Y"),
                "time": s.inicio_sesion.strftime("%H:%M"),
                "ip": s.ip_address or "127.0.0.1",
                "timestamp": s.inicio_sesion.isoformat() + "Z"
            })
            
        # 2. Análisis
        analisis = ResultadoFraude.query.join(CargaFinanciera).order_by(desc(ResultadoFraude.analizado_en)).limit(50).all()
        for a in analisis:
            actividades.append({
                "id": f"analisis_{a.resultado_id}",
                "user": "Sistema ML",
                "userInitials": "ML",
                "action": "Generó análisis",
                "target": f"Carga #{a.carga_id}",
                "type": "analysis",
                "date": a.analizado_en.strftime("%d %b %Y"),
                "time": a.analizado_en.strftime("%H:%M"),
                "ip": "Localhost",
                "timestamp": a.analizado_en.isoformat() + "Z"
            })
            
        # 3. Notificaciones (Alertas)
        notificaciones = Notificacion.query.join(UsuarioApp).order_by(desc(Notificacion.creado_en)).limit(50).all()
        for n in notificaciones:
            actividades.append({
                "id": f"notif_{n.notificacion_id}",
                "user": "Sistema",
                "userInitials": "SYS",
                "action": "Generó alerta" if n.tipo_notificacion == 'alerta_fraude' else "Generó notificación",
                "target": n.titulo,
                "type": "alert" if n.tipo_notificacion == 'alerta_fraude' else "system",
                "date": n.creado_en.strftime("%d %b %Y"),
                "time": n.creado_en.strftime("%H:%M"),
                "ip": "Localhost",
                "timestamp": n.creado_en.isoformat() + "Z"
            })
            
        # 4. Reportes
        reportes = Reporte.query.join(UsuarioApp).order_by(desc(Reporte.generado_en)).limit(50).all()
        for r in reportes:
            actividades.append({
                "id": f"rep_{r.reporte_id}",
                "user": f"{r.usuario.nombre} {r.usuario.apellido}",
                "userInitials": f"{r.usuario.nombre[0]}{r.usuario.apellido[0]}".upper() if r.usuario.nombre else "U",
                "action": "Generó reporte",
                "target": f"{r.tipo_reporte} - Formato {r.formato}",
                "type": "report",
                "date": r.generado_en.strftime("%d %b %Y"),
                "time": r.generado_en.strftime("%H:%M"),
                "ip": "127.0.0.1",
                "timestamp": r.generado_en.isoformat() + "Z"
            })

        # Sort by timestamp desc and format
        actividades.sort(key=lambda x: x["timestamp"], reverse=True)
        
        # Calculate real-time stats
        usuarios_activos = UsuarioApp.query.filter_by(activo=True).count()
        total_reportes = Reporte.query.count()
        total_alertas = ResultadoFraude.query.filter(ResultadoFraude.probabilidad_fraude >= 0.6).count()
        
        # Count activities registered today in UTC
        today_str = datetime.date.today().strftime("%Y-%m-%d")
        hoy_count = sum(1 for act in actividades if act["timestamp"].startswith(today_str))
        
        stats = {
            "hoy": max(hoy_count, 1),
            "activos": usuarios_activos,
            "alertas": total_alertas,
            "reportes": total_reportes
        }
            
        return {
            "actividades": actividades[:100],
            "stats": stats
        }, 200
        
    except Exception as e:
        logging.error(f"Error al obtener bitácora: {str(e)}")
        return {"error": "Error interno del servidor"}, 500
