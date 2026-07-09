'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { loginApi, logoutApi } from '../api/auth';
import { setAccessToken, clearAccessToken } from './storage';
import { AUTH_LOGOUT_EVENT } from '../api/interceptors';
import { parseApiError } from '../utils/errors';
import type { AuthState, AuthUser, LoginCredentials, Role } from '@/frontend/types/auth';

// ---------------------------------------------------------------------------
// Role → portal route mapping
// ---------------------------------------------------------------------------

export const ROLE_DASHBOARD: Record<Role, string> = {
  ADMIN: '/dashboard',
  COACH: '/coach-dashboard',
  STUDENT: '/student/dashboard',
};

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface AuthContextValue extends AuthState {
  login: (credentials: LoginCredentials) => Promise<Role>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ---------------------------------------------------------------------------
// Silent refresh on mount
// Attempts to get a new access token using the HttpOnly refresh cookie.
// If the cookie has expired the user will be redirected to /login on their
// next protected route access — this function simply returns null quietly.
// ---------------------------------------------------------------------------

async function attemptSilentRefresh(): Promise<{ accessToken: string; user: AuthUser } | null> {
  try {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) return null;

    // Backend wraps every response in { success, message, data } — unwrap it.
    const body = (await response.json()) as {
      success: boolean;
      message: string;
      data?: { accessToken: string };
    };

    if (!body.success || !body.data?.accessToken) return null;
    const accessToken = body.data.accessToken;

    // Decode user from the new access token via /me
    const meResponse = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    });

    if (!meResponse.ok) return null;

    const meBody = (await meResponse.json()) as {
      success: boolean;
      message: string;
      data?: AuthUser;
    };

    if (!meBody.success || !meBody.data) return null;

    return { accessToken, user: meBody.data };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  // Track whether the provider is still mounted before calling setState
  const mountedRef = useRef(true);
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // -------------------------------------------------------------------------
  // Initial session restore on mount
  // -------------------------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const result = await attemptSilentRefresh();

      if (cancelled || !mountedRef.current) return;

      if (result) {
        setAccessToken(result.accessToken);
        setState({ user: result.user, isLoading: false, isAuthenticated: true });
      } else {
        setState({ user: null, isLoading: false, isAuthenticated: false });
      }
    }

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // -------------------------------------------------------------------------
  // Listen for the logout broadcast from the interceptor
  // (fires when a silent refresh fails mid-session)
  // -------------------------------------------------------------------------

  useEffect(() => {
    function handleForceLogout() {
      clearAccessToken();
      if (mountedRef.current) {
        setState({ user: null, isLoading: false, isAuthenticated: false });
      }
      router.replace('/login');
      toast.error('Your session has expired. Please log in again.');
    }

    window.addEventListener(AUTH_LOGOUT_EVENT, handleForceLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, handleForceLogout);
  }, [router]);

  // -------------------------------------------------------------------------
  // Login
  // -------------------------------------------------------------------------

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<Role> => {
      try {
        const response = await loginApi(credentials);

        setAccessToken(response.accessToken);
        setState({ user: response.user, isLoading: false, isAuthenticated: true });

        // Navigation is performed by the caller (LoginForm), after this
        // promise resolves — confirmed via diagnostic logging that calling
        // router.replace() here, immediately after setState() in the same
        // synchronous block, does not commit the navigation under
        // React 19 + Next.js 16's App Router batching behavior.
        return response.user.role;
      } catch (err) {
        const { message } = parseApiError(err);
        throw new Error(message);
      }
    },
    [],
  );

  // -------------------------------------------------------------------------
  // Logout
  // -------------------------------------------------------------------------

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Backend logout failed — clear client state anyway
    }
    clearAccessToken();
    setState({ user: null, isLoading: false, isAuthenticated: false });
    router.replace('/login');
  }, [router]);

  // -------------------------------------------------------------------------
  // Context value
  // -------------------------------------------------------------------------

  const value: AuthContextValue = {
    ...state,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within <AuthProvider>');
  }
  return ctx;
}
