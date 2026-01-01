/**
 * Standard success response format
 */
export function successResponse<T>(data: T) {
  return {
    success: true,
    data,
  };
}

/**
 * Standard error response format
 */
export function errorResponse(message: string, errors?: any) {
  return {
    success: false,
    message,
    ...(errors && { errors }),
  };
}
