export type Role = 'ADMIN' | 'COACH' | 'STUDENT';

export type UserStatus = 'ACTIVE' | 'INACTIVE';

export interface AuthUser {
  id: number;
  username: string;
  role: Role;
  status: UserStatus;
}

export interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface MeResponse {
  id: number;
  username: string;
  role: Role;
  status: UserStatus;
}
