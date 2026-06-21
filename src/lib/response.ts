// src/lib/response.ts
// Enforces the standard API response shape: { success, message, data }
// ALL API routes must use these builders — no raw Response() calls

import { NextResponse } from 'next/server'

export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data?: T
}

export function successResponse<T>(
  data: T,
  message: string = 'Success',
  status: number = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ success: true, message, data }, { status })
}

export function errorResponse(
  message: string,
  status: number = 400,
  data?: unknown
): NextResponse<ApiResponse> {
  return NextResponse.json({ success: false, message, data }, { status })
}

export function createdResponse<T>(
  data: T,
  message: string = 'Created successfully'
): NextResponse<ApiResponse<T>> {
  return successResponse(data, message, 201)
}

export function notFoundResponse(
  message: string = 'Resource not found'
): NextResponse<ApiResponse> {
  return errorResponse(message, 404)
}

export function unauthorizedResponse(
  message: string = 'Unauthorized'
): NextResponse<ApiResponse> {
  return errorResponse(message, 401)
}

export function forbiddenResponse(
  message: string = 'Forbidden'
): NextResponse<ApiResponse> {
  return errorResponse(message, 403)
}

export function serverErrorResponse(
  message: string = 'Internal server error'
): NextResponse<ApiResponse> {
  return errorResponse(message, 500)
}