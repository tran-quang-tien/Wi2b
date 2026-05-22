export class AppError extends Error {
  public code: string;
  public status: number;
  public details?: unknown;
  public correlationId?: string;

  constructor(
    message: string,
    code = "INTERNAL_SERVER_ERROR",
    status = 500,
    details?: unknown,
    correlationId?: string
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
    this.correlationId = correlationId;
  }

  public toJSON() {
    return {
      code: this.code,
      message: this.message,
      details: this.details,
      correlationId: this.correlationId,
    };
  }
}
