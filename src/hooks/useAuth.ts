// src/hooks/useAuth.ts
// Auth context hook — implementation in Phase 1.2

export function useAuth() {
  return {
    user: null,
    isLoading: false,
    isAuthenticated: false,
  }
}