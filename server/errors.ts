export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const badRequest = (code: string, message: string, details?: unknown) => new ApiError(400, code, message, details);
export const unauthorized = (message = 'Нужна авторизация через Telegram') => new ApiError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'Действие недоступно') => new ApiError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Не найдено') => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (code: string, message: string, details?: unknown) => new ApiError(409, code, message, details);
