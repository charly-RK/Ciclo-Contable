import api from './api';

export interface CuentaContable {
    id: number;
    codigo: string;
    cuenta: string;
    rubro_economico: number;
    categoria: string | null;
    subcategoria: string | null;
    nivel: number | null;
}

export interface DatosDetalladosResponse {
    carga_id: number;
    nombre_archivo: string;
    fecha_carga: string;
    estado_situacion: CuentaContable[];
    estado_resultados: CuentaContable[];
    total_cuentas_situacion: number;
    total_cuentas_resultados: number;
}

export interface CuentaVertical {
    codigo: string;
    cuenta: string;
    valor: number;
    porcentaje: number;
    categoria: string | null;
}

export interface AnalisisVerticalResponse {
    carga_id: number;
    nombre_archivo: string;
    estado_situacion: {
        total_activos: number;
        cuentas: CuentaVertical[];
    };
    estado_resultados: {
        total_ingresos: number;
        cuentas: CuentaVertical[];
    };
}

export interface CuentaHorizontal {
    cuenta: string;
    periodo_actual: number;
    periodo_anterior: number;
    variacion_absoluta: number;
    variacion_porcentual: number;
}

export interface AnalisisHorizontalResponse {
    empresa_id: number;
    periodo_actual: {
        carga_id: number;
        nombre_archivo: string;
        fecha: string;
    };
    periodo_anterior: {
        carga_id: number;
        nombre_archivo: string;
        fecha: string;
    };
    estado_situacion: CuentaHorizontal[];
    estado_resultados: CuentaHorizontal[];
    total_cargas_disponibles: number;
}

class FinanzasService {
    /**
     * Obtiene datos detallados de una carga (todas las cuentas)
     */
    async obtenerDatosDetallados(cargaId: number): Promise<DatosDetalladosResponse> {
        const response = await api.get(`/finanzas/detalle/${cargaId}`);
        return response.data;
    }

    /**
     * Obtiene análisis vertical de una carga
     */
    async obtenerAnalisisVertical(cargaId: number): Promise<AnalisisVerticalResponse> {
        const response = await api.get(`/finanzas/analisis-vertical/${cargaId}`);
        return response.data;
    }

    /**
     * Obtiene análisis horizontal de una empresa
     */
    async obtenerAnalisisHorizontal(empresaId: number): Promise<AnalisisHorizontalResponse> {
        const response = await api.get(`/finanzas/analisis-horizontal/${empresaId}`);
        return response.data;
    }
}

export default new FinanzasService();
