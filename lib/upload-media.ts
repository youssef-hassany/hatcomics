import { PutObjectCommand } from "@aws-sdk/client-s3";
import { MAX_IMAGE_MB } from "@/constants/media";
import { removeMedia } from "./media";
import { r2 } from "./r2Client";
import { randomUUID } from "crypto";
import path from "path";
import sharp from "sharp";

// Configuration for image compression
const COMPRESSION_CONFIG = {
  maxWidth: 1920,
  maxHeight: 1080,
  quality: 85,
  maxFileSizeMB: 2, // Target max file size after compression
};

async function compressImage(
  buffer: Buffer,
  originalType: string
): Promise<{ buffer: Buffer; contentType: string }> {
  try {
    let sharpInstance = sharp(buffer);

    // Get image metadata to check dimensions
    const metadata = await sharpInstance.metadata();

    // Resize if image is too large
    if (
      (metadata.width && metadata.width > COMPRESSION_CONFIG.maxWidth) ||
      (metadata.height && metadata.height > COMPRESSION_CONFIG.maxHeight)
    ) {
      sharpInstance = sharpInstance.resize(
        COMPRESSION_CONFIG.maxWidth,
        COMPRESSION_CONFIG.maxHeight,
        { fit: "inside", withoutEnlargement: true }
      );
    }

    // Convert and compress based on original type or default to WebP for best compression
    let compressedBuffer: Buffer;
    let contentType: string;

    if (originalType.includes("png")) {
      // For PNG, try WebP first (better compression), fallback to PNG
      compressedBuffer = await sharpInstance
        .webp({ quality: COMPRESSION_CONFIG.quality, effort: 6 })
        .toBuffer();
      contentType = "image/webp";

      // If WebP is still too large, try PNG with compression
      if (
        compressedBuffer.length >
        COMPRESSION_CONFIG.maxFileSizeMB * 1024 * 1024
      ) {
        compressedBuffer = await sharp(buffer)
          .resize(COMPRESSION_CONFIG.maxWidth, COMPRESSION_CONFIG.maxHeight, {
            fit: "inside",
            withoutEnlargement: true,
          })
          .png({ quality: COMPRESSION_CONFIG.quality, compressionLevel: 9 })
          .toBuffer();
        contentType = "image/png";
      }
    } else {
      // For JPEG and other formats, use WebP for best compression
      compressedBuffer = await sharpInstance
        .webp({ quality: COMPRESSION_CONFIG.quality, effort: 6 })
        .toBuffer();
      contentType = "image/webp";

      // If WebP is still too large, try JPEG
      if (
        compressedBuffer.length >
        COMPRESSION_CONFIG.maxFileSizeMB * 1024 * 1024
      ) {
        compressedBuffer = await sharp(buffer)
          .resize(COMPRESSION_CONFIG.maxWidth, COMPRESSION_CONFIG.maxHeight, {
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality: Math.max(60, COMPRESSION_CONFIG.quality - 20) })
          .toBuffer();
        contentType = "image/jpeg";
      }
    }

    console.log(
      `Image compressed: ${buffer.length} bytes → ${
        compressedBuffer.length
      } bytes (${((1 - compressedBuffer.length / buffer.length) * 100).toFixed(
        1
      )}% reduction)`
    );

    return { buffer: compressedBuffer, contentType };
  } catch (error) {
    console.error("Image compression failed, using original:", error);
    // Fallback to original if compression fails
    return { buffer, contentType: originalType };
  }
}

/** Keeps a file's name readable in its URL, and apart from every other upload. */
function uniqueName(originalName: string, ext: string) {
  const baseName = path
    .basename(originalName, path.extname(originalName))
    .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, "-")
    .slice(0, 80);
  // Ten photos uploaded together can share a name and the same millisecond
  return `${baseName || "upload"}-${Date.now()}${randomUUID().slice(0, 8)}${ext}`;
}

export async function uploadImageToR2(
  req: Request,
  folder: string
): Promise<{ fileUrl: string }> {
  const formData = await req.formData();
  return uploadImageToR2FromServer(formData.get("file") as File, folder);
}

/** The images sent in a form, under any of these field names. */
export const imagesIn = (formData: FormData, ...fields: string[]) =>
  fields
    .flatMap((field) => formData.getAll(field))
    .filter((value): value is File => value instanceof File && value.size > 0);

/** What's wrong with these images, or null when they can be uploaded. */
export function imagesProblem(images: File[], max: number) {
  if (images.length > max) return `You can add up to ${max} images.`;
  if (images.some((image) => !image.type.startsWith("image/"))) return "Only image files can be added.";
  if (images.some((image) => image.size > MAX_IMAGE_MB * 1024 * 1024)) {
    return `Each image can be up to ${MAX_IMAGE_MB} MB.`;
  }
  return null;
}

/** Uploads images side by side. If one fails, none are kept. */
export async function uploadImages(images: File[], folder: string): Promise<string[]> {
  const results = await Promise.allSettled(
    images.map((image) => uploadImageToR2FromServer(image, folder))
  );
  const urls = results.flatMap((r) => (r.status === "fulfilled" ? r.value.fileUrl : []));
  const failed = results.find((r) => r.status === "rejected");
  if (failed) {
    removeMedia(urls);
    throw failed.reason;
  }
  return urls;
}

export async function uploadImageToR2FromServer(
  file: File,
  folder: string
): Promise<{ fileUrl: string }> {
  if (!file) throw new Error("No file uploaded");

  // Check if it's an image
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files are allowed");
  }

  // Check original file size
  const maxOriginalSizeMB = 50; // 50MB max original size
  if (file.size > maxOriginalSizeMB * 1024 * 1024) {
    throw new Error(`File too large. Maximum size is ${maxOriginalSizeMB}MB`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const originalBuffer = Buffer.from(arrayBuffer);

  // Compress the image
  const { buffer: compressedBuffer, contentType } = await compressImage(
    originalBuffer,
    file.type
  );

  // Use appropriate extension based on final content type
  let ext = ".webp"; // Default to webp
  if (contentType === "image/jpeg") ext = ".jpg";
  else if (contentType === "image/png") ext = ".png";

  const key = `${folder}/${uniqueName(file.name || "upload", ext)}`;

  // Upload to R2
  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME!,
    Key: key,
    Body: compressedBuffer,
    ContentType: contentType,
    // Optional: Add cache control headers
    CacheControl: "public, max-age=31536000", // 1 year cache
  });

  await r2.send(command);

  // Construct the public URL
  const fileUrl = `${process.env.R2_PUBLIC_URL}/${key}`;
  return { fileUrl };
}
