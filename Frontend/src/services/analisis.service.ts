import api from './api';

export interface AnalisisResponse {
    resultado_id: number;
    carga_id: number;
    empresa_id: number;
    nombre_empresa?: string;
    nombre_archivo?: string;
    es_fraude: boolean;
    probabilidad_fraude: number;
    resultado_texto: string;
    ratios: {
        liquidez_corriente: number | null;
        prueba_acida: number | null;
        margen_neto: number | null;
        nivel_endeudamiento: number | null;
    };
    analizado_en: string;
    analizado_por: number;
}

export interface AnalisisListItem {
    resultado_id: number;
    carga_id: number;
    empresa_id: number;
    nombre_archivo: string | null;
    nombre_usuario?: string;
    duracion?: string;
    es_fraude: boolean;
    probabilidad_fraude: number;
    resultado_texto: string;
    analizado_en: string;
}

export interface ModelMetrics {
    modelo: string;
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
    auc_roc: number;
    seleccionado?: boolean;
}

export interface ModelosComparacionResponse {
    modelos: ModelMetrics[];
    modelo_seleccionado: string;
    criterio_seleccion: {
        f1_score_peso: number;
        auc_roc_peso: number;
        recall_peso: number;
    };
    razonamiento: string;
}

class AnalisisService {
    /**
     * Ejecuta análisis de fraude para una carga
     */
    async ejecutarAnalisis(cargaId: number): Promise<AnalisisResponse> {
        const response = await api.post(`/analisis/ejecutar/${cargaId}`);
        return response.data;
    }

    /**
     * Obtiene el resultado de análisis de una carga
     */
    async obtenerAnalisis(cargaId: number): Promise<AnalisisResponse> {
        const response = await api.get(`/analisis/${cargaId}`);
        return response.data;
    }

    /**
     * Lista todos los análisis de una empresa
     */
    async listarAnalisisEmpresa(empresaId: number): Promise<{ empresa_id: number; analisis: AnalisisListItem[]; total: number }> {
        const response = await api.get(`/analisis/empresa/${empresaId}`);
        return response.data;
    }

    /**
     * Lista todos los análisis de todas las empresas
     */
    async listarTodosAnalisis(): Promise<{ analisis: (AnalisisListItem & { nombre_empresa: string })[]; total: number }> {
        const response = await api.get('/analisis/todos');
        return response.data;
    }

    /**
     * Obtiene métricas de comparación de modelos ML
     */
    async obtenerMetricasModelos(): Promise<ModelosComparacionResponse> {
        const response = await api.get('/analisis/modelos/metricas');
        return response.data;
    }

    /**
     * Obtiene información del modelo seleccionado
     */
    async obtenerModeloSeleccionado(): Promise<any> {
        const response = await api.get('/analisis/modelos/seleccionado');
        return response.data;
    }

    // --- Nuevos Métodos ---

    async registrarReporte(data: { empresa_id: number; tipo_reporte: string; formato?: string; parametros?: any }): Promise<any> {
        const response = await api.post('/analisis/reportes', data);
        return response.data;
    }

    async listarReportes(empresaId: number): Promise<any> {
        const response = await api.get(`/analisis/reportes/${empresaId}`);
        return response.data;
    }
}

export default new AnalisisService();
