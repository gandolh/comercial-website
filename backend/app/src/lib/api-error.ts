export class AppError extends Error {
  readonly statusCode: number;
  readonly publicMessage: string;
  retryAfterSeconds?: number;
  override readonly cause?: unknown;

  constructor(statusCode: number, publicMessage: string, cause?: unknown) {
    super(publicMessage);
    this.statusCode = statusCode;
    this.publicMessage = publicMessage;
    this.cause = cause;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static notFound(): AppError {
    return new AppError(404, "not found");
  }

  static unauthorized(): AppError {
    return new AppError(401, "unauthorized");
  }

  static forbidden(): AppError {
    return new AppError(403, "forbidden");
  }

  static validation(message: string): AppError {
    return new AppError(422, message);
  }

  static conflict(message: string): AppError {
    return new AppError(409, message);
  }

  static rateLimit(retryAfterSeconds?: number): AppError {
    const error = new AppError(429, "rate limit exceeded");
    if (retryAfterSeconds !== undefined) error.retryAfterSeconds = retryAfterSeconds;
    return error;
  }

  static internal(cause?: unknown): AppError {
    return new AppError(500, "internal error", cause);
  }
}

export function fixedValidationMessage(message: string): () => AppError {
  return () => AppError.validation(message);
}
