import api from './api';

export interface NotificacionItem {
    notificacion_id: number;
    tipo_notificacion: string;
    categoria?: string;
    prioridad: 'Alta' | 'Normal' | 'Baja';
    titulo: string;
    mensaje: string;
    leido: boolean;
    relacionado_tipo?: string;
    relacionado_id?: number;
    accion_url?: string;
    creado_en: string;
    tiempo_relativo: string;
}

export interface AlertaItem {
    resultado_id: number;
    carga_id: number;
    empresa: string;
    empresa_id: number;
    nombre_archivo?: string;
    probabilidad_fraude: number;
    es_fraude: boolean;
    severity: 'critical' | 'high' | 'medium' | 'low';
    estado_alerta: 'abierta' | 'investigando' | 'resuelta';
    analizado_en: string;
    liquidez_corriente: number | null;
    nivel_endeudamiento: number | null;
}

export interface DashboardStats {
    resumen: {
        total_empresas: number;
        total_analisis: number;
        total_cargas_completadas: number;
        alertas_activas: number;
        fraude: number;
        no_fraude: number;
        sin_analizar: number;
        riesgo_alto: number;
        riesgo_medio: number;
        riesgo_bajo: number;
    };
    analisis_recientes: {
        resultado_id: number;
        carga_id: number;
        empresa: string;
        probabilidad_fraude: number;
        es_fraude: boolean;
        analizado_en: string;
    }[];
    top_riesgo: {
        empresa: string;
        max_probabilidad: number;
        total_analisis: number;
    }[];
}

class ExtraService {
    async getDashboardStats(): Promise<DashboardStats> {
        const res = await api.get('/dashboard/stats');
        return res.data;
    }

    async getAlertas(): Promise<{ alertas: AlertaItem[]; total: number }> {
        const res = await api.get('/alertas');
        return res.data;
    }

    async actualizarEstadoAlerta(resultadoId: number, estado: string): Promise<void> {
        await api.patch(`/alertas/${resultadoId}/estado`, { estado_alerta: estado });
    }

    async getNotificaciones(): Promise<{ notificaciones: NotificacionItem[]; total: number; no_leidas: number }> {
        const res = await api.get('/notificaciones');
        return res.data;
    }

    async getNoLeidas(): Promise<number> {
        const res = await api.get('/notificaciones/no-leidas');
        return res.data.no_leidas;
    }

    async marcarLeida(id: number): Promise<void> {
        await api.patch(`/notificaciones/${id}/leer`);
    }

    async marcarTodasLeidas(): Promise<void> {
        await api.patch('/notificaciones/leer-todas');
    }

    async eliminarNotificacion(id: number): Promise<void> {
        await api.delete(`/notificaciones/${id}`);
    }

    async getBitacora(): Promise<{ actividades: any[] }> {
        const res = await api.get('/auditoria');
        return res.data;
    }

    async getPerfilCompleto(): Promise<any> {
        const res = await api.get('/perfil');
        return res.data;
    }
}

export default new ExtraService();
