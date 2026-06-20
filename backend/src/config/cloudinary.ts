import { v2 as cloudinary } from "cloudinary";
import { env } from "@config/env";
import { BadRequestError } from "@common/errors";
import { logger } from "@common/logger";

const PLACEHOLDER_VALUES = new Set([
  "your-cloud-name",
  "your-api-key",
  "your-api-secret",
]);

export function isCloudinaryConfigured(): boolean {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }

  if (
    PLACEHOLDER_VALUES.has(CLOUDINARY_CLOUD_NAME) ||
    PLACEHOLDER_VALUES.has(CLOUDINARY_API_KEY) ||
    PLACEHOLDER_VALUES.has(CLOUDINARY_API_SECRET)
  ) {
    return false;
  }

  return true;
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface CloudinaryUploadResult {
  fileUrl: string;
  publicId: string;
}

function localStubUpload(
  fileName: string,
  buffer?: Buffer,
  mimeType?: string,
): CloudinaryUploadResult {
  if (buffer && mimeType?.startsWith("image/")) {
    return {
      fileUrl: `data:${mimeType};base64,${buffer.toString("base64")}`,
      publicId: `taskflow/local/${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
    };
  }

  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const publicId = `taskflow/local/${Date.now()}-${safeName}`;
  return {
    fileUrl: `https://res.cloudinary.com/demo/image/upload/${publicId}`,
    publicId,
  };
}

export async function uploadToCloudinary(
  buffer: Buffer,
  fileName: string,
  folder = "taskflow/attachments",
  mimeType?: string,
): Promise<CloudinaryUploadResult> {
  if (env.NODE_ENV === "test" || !isCloudinaryConfigured()) {
    if (env.NODE_ENV === "development") {
      logger.warn("Cloudinary not configured — using local stub for file upload");
    }
    return localStubUpload(fileName, buffer, mimeType);
  }

  const resourceType = mimeType?.startsWith("image/") ? "image" : "auto";

  try {
    return await new Promise<CloudinaryUploadResult>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: resourceType,
          use_filename: true,
          unique_filename: true,
        },
        (error, result) => {
          if (error || !result) {
            reject(error ?? new Error("Cloudinary upload failed"));
            return;
          }

          resolve({
            fileUrl: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      stream.end(buffer);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Cloudinary upload failed";
    logger.error({ err: error }, "Cloudinary upload failed");
    throw new BadRequestError(`File upload failed: ${message}`);
  }
}

export async function deleteFromCloudinary(publicId: string): Promise<void> {
  if (env.NODE_ENV === "test" || !isCloudinaryConfigured()) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "auto" });
  } catch (error) {
    logger.warn({ err: error, publicId }, "Cloudinary delete failed — attachment removed from database");
  }
}
