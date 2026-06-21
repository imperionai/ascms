// src/context/AuthContext.tsx
// Auth state provider — implementation in Phase 1.2

'use client'

import { createContext, useContext, ReactNode } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider value={null}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext() {
  return useContext(AuthContext)
}