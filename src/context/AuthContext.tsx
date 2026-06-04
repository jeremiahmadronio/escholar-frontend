import { createContext, useState, type ReactNode } from 'react';
import { STORAGE_KEYS } from '../config/constants';
import { authApi, type AuthResponse } from '../config/api/auth.api';
import type { Role } from '../types';

export interface AuthUser {
  userId?: number;
  email: string;
  role: Role;
  profileCompleted: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  saveSession: (auth: AuthResponse) => void;
  markProfileCompleted: () => void;
  logout: () => Promise<void>;
}

const USER_STORAGE_KEY = 'escholar_auth_user';

export const AuthContext = createContext<AuthContextValue | null>(null);

/** Returns the default dashboard route for a given user role. */
export function getRoleHomePath(role: Role): string {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'PROVIDER':
      return '/provider/dashboard';
    case 'STUDENT':
    default:
      return '/student/dashboard';
  }
}

function loadStoredUser(): AuthUser | null {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!token || !raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

/** Provides authentication state, session persistence, and logout actions to the app. */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(loadStoredUser);

  const saveSession = (auth: AuthResponse) => {
    if (auth.accessToken) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, auth.accessToken);
    }
    if (auth.refreshToken) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, auth.refreshToken);
    }
    const nextUser: AuthUser = {
      userId: auth.userId,
      email: auth.email,
      role: auth.role,
      profileCompleted: auth.profileCompleted,
    };
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const markProfileCompleted = () => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, profileCompleted: true };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    try {
      await authApi.logout(refreshToken);
    } catch {
      // Ignore network errors during logout
    } finally {
      localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      localStorage.removeItem(USER_STORAGE_KEY);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        saveSession,
        markProfileCompleted,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
