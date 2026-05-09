import api from './api';

export interface EmpresaResponse {
    empresa_id: number;
    nombre: string;
    ruc: string;
    razon_social: string;
    direccion: string;
    telefono: string;
    email_contacto: string;
    total_cargas: number;
    ultima_carga: string | null;
    estado_ultima_carga: 'pending' | 'processing' | 'completed' | 'error' | null;
}

export interface EmpresaDetalleResponse extends EmpresaResponse {
    cargas: Array<{
        carga_id: number;
        nombre_archivo: string;
        fecha_carga: string;
        estado: string;
        progreso: number;
        filas_procesadas: number;
    }>;
}

class EmpresaService {
    /**
     * Lista todas las empresas
     */
    async listarEmpresas(): Promise<{ empresas: EmpresaResponse[]; total: number }> {
        const response = await api.get('/empresas');
        return response.data;
    }

    /**
     * Obtiene detalles de una empresa específica
     */
    async obtenerEmpresa(empresaId: number): Promise<EmpresaDetalleResponse> {
        const response = await api.get(`/empresas/${empresaId}`);
        return response.data;
    }

    /**
     * Actualiza una empresa
     */
    async actualizarEmpresa(empresaId: number, data: any): Promise<any> {
        const response = await api.put(`/empresas/${empresaId}`, data);
        return response.data;
    }

    /**
     * Elimina una empresa
     */
    async eliminarEmpresa(empresaId: number): Promise<any> {
        const response = await api.delete(`/empresas/${empresaId}`);
        return response.data;
    }
}

export default new EmpresaService();
