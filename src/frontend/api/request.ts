import { type AxiosRequestConfig } from 'axios';
import apiClient from './client';
import type { ApiResponse } from './types';

/**
 * Every backend route handler wraps its payload in { success, message, data }
 * (see src/lib/response.ts). These helpers unwrap that envelope once, here,
 * so every call site can work with the real payload type directly instead
 * of re-unwrapping .data.data everywhere it's used.
 */
async function unwrap<T>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await promise;
  return response.data.data as T;
}

/**
 * Typed GET helper.
 */
export async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return unwrap<T>(apiClient.get<ApiResponse<T>>(url, config));
}

/**
 * Typed POST helper.
 */
export async function post<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  return unwrap<T>(apiClient.post<ApiResponse<T>>(url, data, config));
}

/**
 * Typed PUT helper.
 */
export async function put<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  return unwrap<T>(apiClient.put<ApiResponse<T>>(url, data, config));
}

/**
 * Typed PATCH helper.
 */
export async function patch<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  return unwrap<T>(apiClient.patch<ApiResponse<T>>(url, data, config));
}

/**
 * Typed DELETE helper.
 */
export async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return unwrap<T>(apiClient.delete<ApiResponse<T>>(url, config));
}
