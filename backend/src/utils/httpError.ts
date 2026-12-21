// An error that carries an HTTP status code and a stable machine-readable code.
// Controllers and services throw this; the error-handling middleware formats it.

export class HttpError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = code;
  }
}
