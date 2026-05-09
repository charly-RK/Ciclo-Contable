// Frontend/src/services/auth.service.ts
import api from './api';
import {
    User,
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    RecuperarPasswordRequest,
    ResetPasswordRequest,
} from '@/types/auth.types';

class AuthService {
    async login(data: LoginRequest): Promise<LoginResponse> {
        const response = await api.post<LoginResponse>('/auth/login', data);
        if (response.data.access_token) {
            this.setToken(response.data.access_token);
        }
        return response.data;
    }

    async register(data: RegisterRequest): Promise<void> {
        await api.post('/auth/register', data);
    }

    async me(): Promise<User> {
        const response = await api.get<User>('/auth/me');
        return response.data;
    }

    async recuperarPassword(data: RecuperarPasswordRequest): Promise<void> {
        await api.post('/auth/recuperar-password', data);
    }

    async resetPassword(data: ResetPasswordRequest): Promise<void> {
        await api.post('/auth/reset-password', data);
    }

    setToken(token: string): void {
        localStorage.setItem('access_token', token);
    }

    getToken(): string | null {
        return localStorage.getItem('access_token');
    }

    removeToken(): void {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
    }

    isAuthenticated(): boolean {
        return !!this.getToken();
    }
}

export default new AuthService();
