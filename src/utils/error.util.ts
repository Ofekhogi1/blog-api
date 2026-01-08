/**
 * Custom application error class
 * Extends the native Error class to include HTTP status codes
 */
export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  /**
   * Create a new AppError
   * @param message - Error message
   * @param statusCode - HTTP status code
   */
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    // Maintains proper stack trace for where error was thrown
    Error.captureStackTrace(this, this.constructor);
  }
}
