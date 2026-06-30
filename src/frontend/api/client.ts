import axios from 'axios';

/**
 * Single Axios instance used across the entire application.
 *
 * - baseURL is relative so requests always go to the same Next.js origin.
 * - withCredentials ensures the HttpOnly refresh cookie is sent on
 *   every request, including the silent refresh call to /api/auth/refresh.
 * - Interceptors are attached separately in interceptors.ts to keep
 *   this file responsible for configuration only.
 */
const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export default apiClient;
