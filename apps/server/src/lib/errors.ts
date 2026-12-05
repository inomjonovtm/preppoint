export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message?: string,
    public details?: unknown,
  ) {
    super(message ?? code);
  }
}

export const badRequest = (message?: string, details?: unknown) => new HttpError(400, 'bad_request', message, details);
export const unauthorized = (message?: string) => new HttpError(401, 'unauthorized', message);
export const forbidden = (code = 'forbidden', message?: string) => new HttpError(403, code, message);
export const notFound = (message?: string) => new HttpError(404, 'not_found', message);
export const conflict = (message?: string) => new HttpError(409, 'conflict', message);
export const rateLimited = () => new HttpError(429, 'rate_limited', 'Juda ko\'p so\'rov');
export const premiumRequired = () => new HttpError(403, 'premium_required', 'Premium kerak');
