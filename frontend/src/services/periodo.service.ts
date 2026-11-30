import api from './api';

export interface PeriodoFiscal {
    periodo_id: number;
    tipo_periodo: string; // 'Mensual', 'Trimestral', 'Anual'
    año: number;
    mes?: number;
    trimestre?: number;
    fecha_inicio: string;
    fecha_fin: string;
    cerrado: boolean;
    observaciones?: string;
}

class PeriodoService {
    /**
     * Lista los periodos fiscales de una empresa
     */
    async listarPeriodos(empresaId: number): Promise<{ periodos: PeriodoFiscal[] }> {
        const response = await api.get(`/empresas/${empresaId}/periodos`);
        return response.data;
    }

    /**
     * Crea un nuevo periodo fiscal
     */
    async crearPeriodo(empresaId: number, data: Omit<PeriodoFiscal, 'periodo_id' | 'cerrado'>): Promise<any> {
        const response = await api.post(`/empresas/${empresaId}/periodos`, data);
        return response.data;
    }

    /**
     * Elimina un periodo fiscal
     */
    async eliminarPeriodo(periodoId: number): Promise<any> {
        const response = await api.delete(`/periodos/${periodoId}`);
        return response.data;
    }
}

export default new PeriodoService();
