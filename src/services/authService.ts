import { UserAccount } from '../types/domain';
import { dbStore, ensureUserSeeded, initializeStore } from './storageService';

export interface AuthValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLoginInput(email: string, password: string): AuthValidationResult {
  const errors: Record<string, string> = {};
  if (!email.trim()) {
    errors.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Format alamat email tidak valid.';
  }
  if (!password) {
    errors.password = 'Kata sandi wajib diisi.';
  } else if (password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRegisterInput(params: {
  name: string;
  email: string;
  organization: string;
  password: string;
  confirmPassword: string;
}): AuthValidationResult {
  const errors: Record<string, string> = {};
  if (!params.name.trim() || params.name.trim().length < 2) {
    errors.name = 'Nama lengkap minimal 2 karakter.';
  }
  if (!params.email.trim()) {
    errors.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_REGEX.test(params.email.trim())) {
    errors.email = 'Format alamat email tidak valid.';
  }
  if (!params.organization.trim()) {
    errors.organization = 'Nama organisasi atau instansi wajib diisi.';
  }
  if (!params.password) {
    errors.password = 'Kata sandi wajib diisi.';
  } else if (params.password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }
  if (params.confirmPassword !== params.password) {
    errors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export const authService = {
  init(): UserAccount | null {
    initializeStore();
    const sessionId = dbStore.getSessionUserId();
    if (!sessionId) return null;
    const user = dbStore.getUsers().find((u) => u.id === sessionId) || null;
    if (user) ensureUserSeeded(user.id);
    return user;
  },

  login(email: string, password: string): { success: boolean; user?: UserAccount; error?: string } {
    const check = validateLoginInput(email, password);
    if (!check.valid) {
      return { success: false, error: Object.values(check.errors)[0] };
    }
    const normalized = email.trim().toLowerCase();
    const users = dbStore.getUsers();
    const found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found || found.passwordHash !== password) {
      return {
        success: false,
        error: 'Email atau kata sandi tidak cocok. Silakan periksa kembali kredensial Anda.',
      };
    }
    ensureUserSeeded(found.id);
    dbStore.setSessionUserId(found.id);
    return { success: true, user: found };
  },

  register(params: {
    name: string;
    email: string;
    organization: string;
    role: UserAccount['role'];
    password: string;
    confirmPassword: string;
  }): { success: boolean; user?: UserAccount; error?: string } {
    const check = validateRegisterInput(params);
    if (!check.valid) {
      return { success: false, error: Object.values(check.errors)[0] };
    }
    const normalized = params.email.trim().toLowerCase();
    const users = dbStore.getUsers();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return {
        success: false,
        error: 'Email sudah terdaftar. Silakan masuk menggunakan akun tersebut.',
      };
    }

    const newUser: UserAccount = {
      id: `usr-${Date.now()}`,
      name: params.name.trim(),
      email: normalized,
      passwordHash: params.password,
      role: params.role,
      organization: params.organization.trim(),
      createdAt: new Date().toISOString(),
    };

    dbStore.saveUsers([newUser, ...users]);
    ensureUserSeeded(newUser.id);
    dbStore.setSessionUserId(newUser.id);
    return { success: true, user: newUser };
  },

  logout(): void {
    dbStore.setSessionUserId(null);
  },
};
