// Frontend/src/utils/passwordStrength.ts

export interface PasswordStrength {
    score: number; // 0-4
    label: string; // 'Muy débil', 'Débil', 'Media', 'Fuerte', 'Muy fuerte'
    color: string; // Color class for UI
    percentage: number; // 0-100 for progress bar
    feedback: string[]; // Array of feedback messages
}

export function calculatePasswordStrength(password: string): PasswordStrength {
    let score = 0;
    const feedback: string[] = [];

    // Criterios de validación
    const hasMinLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[\W_]/.test(password);

    // Calcular score
    if (hasMinLength) score++;
    if (hasUpperCase) score++;
    if (hasLowerCase) score++;
    if (hasNumber) score++;
    if (hasSpecialChar) score++;

    // Bonus por longitud extra
    if (password.length >= 12) score += 0.5;
    if (password.length >= 16) score += 0.5;

    // Normalizar score a 0-4
    score = Math.min(4, score);

    // Generar feedback
    if (!hasMinLength) {
        feedback.push('Mínimo 8 caracteres');
    } else {
        feedback.push('✓ Mínimo 8 caracteres');
    }

    if (!hasUpperCase) {
        feedback.push('Falta una letra mayúscula');
    } else {
        feedback.push('✓ Contiene mayúscula');
    }

    if (!hasLowerCase) {
        feedback.push('Falta una letra minúscula');
    } else {
        feedback.push('✓ Contiene minúscula');
    }

    if (!hasNumber) {
        feedback.push('Falta un número');
    } else {
        feedback.push('✓ Contiene número');
    }

    if (!hasSpecialChar) {
        feedback.push('Falta un carácter especial (!@#$%^&*)');
    } else {
        feedback.push('✓ Contiene carácter especial');
    }

    // Determinar label y color
    let label = '';
    let color = '';
    let percentage = 0;

    if (score <= 1) {
        label = 'Muy débil';
        color = 'text-red-600 dark:text-red-400';
        percentage = 20;
    } else if (score <= 2) {
        label = 'Débil';
        color = 'text-orange-600 dark:text-orange-400';
        percentage = 40;
    } else if (score <= 3) {
        label = 'Media';
        color = 'text-yellow-600 dark:text-yellow-400';
        percentage = 60;
    } else if (score <= 4) {
        label = 'Fuerte';
        color = 'text-green-600 dark:text-green-400';
        percentage = 80;
    } else {
        label = 'Muy fuerte';
        color = 'text-green-700 dark:text-green-300';
        percentage = 100;
    }

    return {
        score,
        label,
        color,
        percentage,
        feedback,
    };
}
