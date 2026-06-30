/**
 * Standard API response envelope — matches src/lib/response.ts exactly.
 * Every route handler in this project wraps its payload this way:
 *   { success: true,  message: "...", data: T }
 *   { success: false, message: "...", data?: unknown }
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

/**
 * Standard envelope for successful list responses.
 */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Standard envelope for single-resource responses.
 */
export interface ResourceResponse<T> {
  data: T;
}

/**
 * Generic success message response.
 */
export interface MessageResponse {
  message: string;
}
