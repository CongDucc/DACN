import { NextResponse } from 'next/server';
import { PaginationResponse } from '@/types/api';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: PaginationResponse;
}

export function successResponse<T>(data: T, message?: string, pagination?: PaginationResponse) {
  return {
    success: true,
    data,
    message,
    ...(pagination && { pagination }),
  } as ApiResponse<T>;
}

export function errorResponse(error: string, status?: number) {
  return {
    success: false,
    error,
  } as ApiResponse;
}

export function notFoundResponse(message: string = 'Resource not found') {
  return errorResponse(message);
}

export function unauthorizedResponse(message: string = 'Unauthorized') {
  return errorResponse(message);
}

export function serverErrorResponse(message: string = 'Internal server error') {
  return errorResponse(message);
}
