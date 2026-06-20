import multer from "multer";
import type { Request, Response, NextFunction } from "express";
import { BadRequestError } from "@common/errors";

export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024;

export const ALLOWED_AVATAR_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] as const;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_AVATAR_MIME_TYPES.includes(file.mimetype as (typeof ALLOWED_AVATAR_MIME_TYPES)[number])) {
      cb(null, true);
      return;
    }

    cb(new BadRequestError("Only JPEG, PNG, GIF, and WebP images are allowed"));
  },
});

export function uploadAvatar(req: Request, res: Response, next: NextFunction): void {
  upload.single("avatar")(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        next(new BadRequestError("Avatar exceeds maximum size of 2MB"));
        return;
      }
      next(new BadRequestError(err.message));
      return;
    }

    if (err) {
      next(err);
      return;
    }

    next();
  });
}
