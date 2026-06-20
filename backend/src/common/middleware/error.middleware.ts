import type { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { AppError } from "@common/errors/app-error";
import { logger } from "@common/logger";
import { env } from "@config/env";

function formatZodErrors(error: ZodError): { field: string; message: string }[] {
  return error.errors.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}

export const errorMiddleware: ErrorRequestHandler = (
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  // Zod validation error
  if (err instanceof ZodError) {
    res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: formatZodErrors(err),
    });
    return;
  }

  // Operational application error
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error({ err, req: { method: req.method, url: req.url } }, err.message);
    }
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  // Prisma known request error (e.g. unique constraint violation)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const fields = (err.meta?.["target"] as string[])?.join(", ") ?? "field";
      res.status(409).json({
        success: false,
        message: `A record with this ${fields} already exists`,
      });
      return;
    }

    if (err.code === "P2025") {
      res.status(404).json({
        success: false,
        message: "Record not found",
      });
      return;
    }

    logger.error({ err }, "Prisma known error");
    res.status(400).json({ success: false, message: "Database request error" });
    return;
  }

  // Prisma validation error
  if (err instanceof Prisma.PrismaClientValidationError) {
    logger.error({ err }, "Prisma validation error");
    res.status(400).json({ success: false, message: "Invalid data provided" });
    return;
  }

  // Unknown / programming errors
  const message = err instanceof Error ? err.message : "Internal server error";
  logger.error({ err, req: { method: req.method, url: req.url } }, "Unhandled error");

  res.status(500).json({
    success: false,
    message: env.NODE_ENV === "production" ? "Internal server error" : message,
    ...(env.NODE_ENV !== "production" && err instanceof Error
      ? { stack: err.stack }
      : {}),
  });
};
