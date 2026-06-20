import type { Request, Response, NextFunction, RequestHandler } from "express";
import type { ZodSchema, ZodError } from "zod";

type ValidateTarget = "body" | "query" | "params";

/**
 * Factory that returns a middleware which validates the specified request target
 * against the provided Zod schema. Parsed/coerced output is written back to the
 * request object so downstream handlers receive correctly typed data.
 */
export function validate(schema: ZodSchema, target: ValidateTarget = "body"): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      next(result.error as ZodError);
      return;
    }

    // Replace target with parsed (and potentially coerced/transformed) values
    (req as unknown as Record<string, unknown>)[target] = result.data;
    next();
  };
}
