// Frontend/src/services/api.ts
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : 'https://ciclo-contable.onrender.com');

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor para manejar errores y sanitizar respuestas para el usuario final
function sanitizarMensajeError(rawMsg: any): string {
    if (!rawMsg || typeof rawMsg !== 'string') {
        return "Ocurrió un problema inesperado al procesar la solicitud.";
    }

    const lower = rawMsg.toLowerCase();

    // Palabras clave que denotan errores internos de base de datos o SQL
    const patronesTecnicos = [
        'psycopg',
        'sqlalchemy',
        'notnullviolation',
        'uniqueviolation',
        'foreignkeyviolation',
        'checkviolation',
        'integrityerror',
        'operationalerror',
        'databaseerror',
        'syntax error',
        'violates not-null',
        'violates foreign key',
        'duplicate key',
        'traceback',
        '[sql:',
        'null value in column',
        'failing row contains',
        'relation "'
    ];

    const esTecnico = patronesTecnicos.some(patron => lower.includes(patron));

    if (esTecnico) {
        if (lower.includes('unique') || lower.includes('duplicate key')) {
            return "El registro ya existe en el sistema o tiene información duplicada.";
        }
        if (lower.includes('not-null') || lower.includes('notnull') || lower.includes('null value')) {
            return "No se pudo completar la operación porque existen datos relacionados o faltan campos obligatorios.";
        }
        if (lower.includes('foreign key') || lower.includes('foreignkey')) {
            return "No se puede eliminar o modificar este registro porque tiene información vinculada.";
        }
        return "No se pudo procesar la solicitud en este momento. Por favor, inténtelo de nuevo más tarde.";
    }

    return rawMsg;
}

// Interceptor para agregar el token JWT a todas las peticiones
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Interceptor para manejar errores de autenticación y sanitizar mensajes técnicos
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Sanitizar mensajes técnicos para que el usuario final nunca vea SQL ni trazas de error
        if (error.response?.data) {
            if (typeof error.response.data === 'object') {
                if (error.response.data.error) {
                    error.response.data.error = sanitizarMensajeError(error.response.data.error);
                }
                if (error.response.data.msg) {
                    error.response.data.msg = sanitizarMensajeError(error.response.data.msg);
                }
                if (error.response.data.detalle) {
                    error.response.data.detalle = sanitizarMensajeError(error.response.data.detalle);
                }
            } else if (typeof error.response.data === 'string') {
                error.response.data = sanitizarMensajeError(error.response.data);
            }
        }

        if (error.response?.status === 401) {
            const token = localStorage.getItem('access_token');
            const isOnLogin = window.location.pathname === '/login';
            // Solo cerrar sesión si el token existe pero el servidor lo rechazó
            // (evitar cierre de sesión por errores de red o endpoints con falla)
            if (!isOnLogin && token) {
                localStorage.removeItem('access_token');
                localStorage.removeItem('user');
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;
