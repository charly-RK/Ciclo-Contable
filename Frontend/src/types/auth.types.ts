// Frontend/src/types/auth.types.ts
export interface User {
    usuario_id: number;
    cedula: string | null;
    nombre: string;
    apellido: string;
    telefono: string | null;
    email: string;
    rol: string;
    creado_en: string;
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    access_token: string;
}

export interface RegisterRequest {
    nombre: string;
    apellido: string;
    email: string;
    password: string;
    confirm_password: string;
}

export interface RecuperarPasswordRequest {
    email: string;
}

export interface ResetPasswordRequest {
    token: string;
    nueva_password: string;
    confirmar_password: string;
}

export interface ApiError {
    msg: string;
}
