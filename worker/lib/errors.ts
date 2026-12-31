import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "ADMIN_MODE_EXPIRED"
  | "REAUTH_REQUIRED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "CSRF_FAILED"
  | "RATE_LIMITED"
  | "DB_ERROR"
  | "INTERNAL_ERROR";

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: ContentfulStatusCode;

  constructor(
    code: ErrorCode,
    message: string,
    status: ContentfulStatusCode = 400
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function jsonError(
  c: Context,
  code: ErrorCode,
  message: string,
  status: ContentfulStatusCode
) {
  return c.json({ error: { code, message } }, status);
}
