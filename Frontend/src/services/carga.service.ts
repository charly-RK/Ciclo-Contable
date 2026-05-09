import api from './api';

export interface CargaCalidad {
    tipo_plantilla: 'COOPERATIVA' | 'PARROQUIA' | 'DESCONOCIDO';
    total_hojas: number;
    cuentas_estado_situacion: number;
    cuentas_estado_resultados: number;
    filas_nulas_corregidas: number;
    warnings: string[];
}

export interface CargaResponse {
    carga_id: number;
    nombre_archivo: string;
    tamano_archivo: number;
    tipo_archivo: string;
    estado: 'pending' | 'processing' | 'completed' | 'error';
    progreso: number;
    hojas_detectadas?: string[];
    filas_procesadas?: number;
    errores?: string[];
    fecha_carga: string;
    fecha_procesamiento?: string;
    empresa_id?: number;
    empresa?: { nombre: string; ruc: string };
    calidad?: CargaCalidad;
}

class UploadService {
    /**
     * Sube un archivo al servidor
     */
    async uploadFile(file: File, onProgress?: (progress: number) => void): Promise<CargaResponse> {
        const formData = new FormData();
        formData.append('file', file);

        const response = await api.post<CargaResponse>('/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                if (onProgress && progressEvent.total) {
                    const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    onProgress(progress);
                }
            },
        });

        return response.data;
    }

    /**
     * Lista todas las cargas del usuario
     */
    async listarCargas(): Promise<{ cargas: CargaResponse[]; total: number }> {
        const response = await api.get('/cargas');
        return response.data;
    }

    /**
     * Obtiene detalles de una carga específica
     */
    async obtenerCarga(cargaId: number): Promise<CargaResponse> {
        const response = await api.get(`/cargas/${cargaId}`);
        return response.data;
    }

    /**
     * Elimina una carga
     */
    async eliminarCarga(cargaId: number): Promise<void> {
        await api.delete(`/cargas/${cargaId}`);
    }

    /**
     * Valida un archivo antes de subirlo (client-side)
     */
    validateFile(file: File): { valid: boolean; error?: string } {
        // Validar extensión
        const allowedExtensions = ['xlsx', 'xls', 'csv'];
        const extension = file.name.split('.').pop()?.toLowerCase();

        if (!extension || !allowedExtensions.includes(extension)) {
            return {
                valid: false,
                error: 'Tipo de archivo no permitido. Solo se aceptan archivos XLSX, XLS y CSV',
            };
        }

        // Validar tamaño (20MB)
        const maxSize = 20 * 1024 * 1024; // 20MB
        if (file.size > maxSize) {
            const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
            return {
                valid: false,
                error: `El archivo excede el tamaño máximo. Tamaño: ${sizeMB}MB, Máximo: 20MB`,
            };
        }

        // Validar que no esté vacío
        if (file.size === 0) {
            return {
                valid: false,
                error: 'El archivo está vacío',
            };
        }

        return { valid: true };
    }
}

export default new UploadService();
