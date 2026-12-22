import type { z } from "zod";
import { ApiError } from "./errors";

/**
 * Parse unknown JSON or query data with Zod and throw a stable VALIDATION_ERROR
 * without leaking internal stack traces or schema details.
 */
export function parseOrThrow<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown
): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues[0];
    const path = first?.path?.length ? `${first.path.join(".")}: ` : "";
    const message = first ? `${path}${first.message}` : "Invalid request payload.";
    throw new ApiError("VALIDATION_ERROR", message, 400);
  }
  return result.data;
}

export async function readJsonBody<T extends z.ZodTypeAny>(
  request: Request,
  schema: T
): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError("BAD_REQUEST", "Request body must be valid JSON.", 400);
  }
  return parseOrThrow(schema, raw);
}
