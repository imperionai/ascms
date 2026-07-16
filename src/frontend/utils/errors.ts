import axios from 'axios';

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

/**
 * Normalizes any thrown value into a consistent ApiError shape.
 * Matches the backend's response format: { success: false, message: string, code?: string }
 */
export function parseApiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const data = err.response?.data as { message?: string; code?: string } | undefined;

    if (data?.message) {
      return { message: data.message, code: data.code, status };
    }
    // Network-level errors (no response received)
    if (!err.response) {
      return {
        message: 'Unable to reach the server. Check your internet connection.',
        status: 0,
      };
    }

    // Fallback for known HTTP statuses with no body
    switch (status) {
      case 400:
        return { message: 'Invalid request.', status };
      case 401:
        return { message: 'Session expired. Please log in again.', status };
      case 403:
        return { message: "You don't have permission to do that.", status };
      case 404:
        return { message: 'Resource not found.', status };
      case 429:
        return { message: 'Too many requests. Please slow down.', status };
      case 503:
        return { message: 'The server is under maintenance.', status };
      default:
        return { message: 'An unexpected error occurred.', status };
    }
  }

  if (err instanceof Error) {
    return { message: err.message };
  }

  return { message: 'An unexpected error occurred.' };
}

/**
 * Returns true if the error is an HTTP 401 from the API.
 */
export function isUnauthorizedError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 401;
}

/**
 * Returns true if the error is an HTTP 503 (maintenance mode).
 */
export function isMaintenanceError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 503;
}
