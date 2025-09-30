// lib/utils/response.ts
import { NextResponse } from 'next/server';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: any;
  errorCode?: string;
}

export function successResponse<T>(data: T, message?: string, status: number = 200): NextResponse {
  return NextResponse.json({
    success: true,
    data,
    message,
  }, { status });
}

export function errorResponse(
  message: string, 
  status: number = 400, 
  errorCode?: string, 
  errors?: any
): NextResponse {
  return NextResponse.json({
    success: false,
    message,
    errorCode,
    errors,
  }, { status });
}

export function validationErrorResponse(errors: any): NextResponse {
  return NextResponse.json({
    success: false,
    message: 'Validation failed',
    errorCode: 'VALIDATION_ERROR',
    errors,
  }, { status: 400 });
}

export function unauthorizedResponse(message: string = 'Authentication required'): NextResponse {
  return NextResponse.json({
    success: false,
    message,
    errorCode: 'UNAUTHORIZED',
  }, { status: 401 });
}

export function forbiddenResponse(message: string = 'Access denied'): NextResponse {
  return NextResponse.json({
    success: false,
    message,
    errorCode: 'FORBIDDEN',
  }, { status: 403 });
}

export function notFoundResponse(message: string = 'Resource not found'): NextResponse {
  return NextResponse.json({
    success: false,
    message,
    errorCode: 'NOT_FOUND',
  }, { status: 404 });
}

export function conflictResponse(message: string = 'Resource already exists'): NextResponse {
  return NextResponse.json({
    success: false,
    message,
    errorCode: 'CONFLICT',
  }, { status: 409 });
}

export function internalServerErrorResponse(message: string = 'Internal server error'): NextResponse {
  return NextResponse.json({
    success: false,
    message,
    errorCode: 'INTERNAL_SERVER_ERROR',
  }, { status: 500 });
}