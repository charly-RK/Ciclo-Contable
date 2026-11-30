// Frontend/src/contexts/AuthContext.tsx
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/types/auth.types';
import authService from '@/services/auth.service';

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (token: string) => Promise<void>;
    logout: () => void;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchUser = async () => {
        try {
            const userData = await authService.me();
            setUser(userData);
            localStorage.setItem('user', JSON.stringify(userData));
        } catch (error) {
            console.error('Error fetching user:', error);
            authService.removeToken();
            setUser(null);
        }
    };

    useEffect(() => {
        const initAuth = async () => {
            const token = authService.getToken();
            if (token) {
                await fetchUser();
            }
            setIsLoading(false);
        };

        initAuth();
    }, []);

    const login = async (token: string) => {
        authService.setToken(token);
        await fetchUser();
    };

    const logout = () => {
        authService.removeToken();
        setUser(null);
    };

    const refreshUser = async () => {
        await fetchUser();
    };

    // Auto logout por inactividad (15 minutos)
    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        const resetTimer = () => {
            clearTimeout(timeoutId);
            if (user) {
                // 15 minutos = 900000 ms
                timeoutId = setTimeout(() => {
                    console.log("Cerrando sesión por inactividad");
                    logout();
                }, 900000);
            }
        };

        if (user) {
            resetTimer();
            // Eventos de actividad, quitando mousemove y scroll para evitar problemas de rendimiento
            const events = ['mousedown', 'keypress', 'touchstart'];
            
            const handleActivity = () => {
                resetTimer();
            };

            events.forEach(event => {
                window.addEventListener(event, handleActivity);
            });

            return () => {
                clearTimeout(timeoutId);
                events.forEach(event => {
                    window.removeEventListener(event, handleActivity);
                });
            };
        }
    }, [user]);

    const value = {
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshUser,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
