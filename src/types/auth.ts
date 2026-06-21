// src/types/auth.ts

export type UserRole = 'ADMIN' | 'COACH' | 'STUDENT'

export interface JWTPayload {
  userId: number
  username: string
  role: UserRole
}

export interface AuthSession {
  user: JWTPayload
  accessToken: string
}