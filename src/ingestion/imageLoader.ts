import type { RawImageBuffer } from "@/engine/imageProcessing";
import type { ImageMetadata } from "@/types/settings";

export const SUPPORTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_WORKING_DIMENSION = 1600; // Safe memory/perf ceiling for live editing

export interface LoadedImage {
  buffer: RawImageBuffer;
  metadata: ImageMetadata;
  dataUrl: string;
}

export class ImageIngestionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageIngestionError";
  }
}

export function validateImageFile(file: File): void {
  const mime = file.type.toLowerCase();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const validExt = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext);

  if (!SUPPORTED_MIME_TYPES.has(mime) && !validExt) {
    throw new ImageIngestionError(
      `Unsupported file format "${file.type || ext}". Supported formats: JPG, JPEG, PNG, WEBP, GIF.`
    );
  }

  if (file.size === 0) {
    throw new ImageIngestionError("The selected file is empty (0 bytes).");
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ImageIngestionError(
      `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 25 MB limit.`
    );
  }
}

async function decodeBlobToSource(
  blob: Blob
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new ImageIngestionError("Failed to decode image file. It may be corrupted."));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function computeBoundedDimensions(w: number, h: number, maxDim: number): { width: number; height: number; wasDownscaled: boolean } {
  if (w <= maxDim && h <= maxDim) {
    return { width: w, height: h, wasDownscaled: false };
  }
  const scale = maxDim / Math.max(w, h);
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    wasDownscaled: true,
  };
}

export async function loadImageFromFile(file: File): Promise<LoadedImage> {
  validateImageFile(file);

  const decoded = await decodeBlobToSource(file);
  try {
    if (decoded.width <= 0 || decoded.height <= 0) {
      throw new ImageIngestionError("Decoded image has invalid dimensions (0x0).");
    }

    const { width, height, wasDownscaled } = computeBoundedDimensions(
      decoded.width,
      decoded.height,
      MAX_WORKING_DIMENSION
    );

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      throw new ImageIngestionError("Canvas 2D context is unavailable in this browser.");
    }

    decoded.draw(ctx, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/png");

    return {
      buffer: {
        width,
        height,
        data: new Uint8ClampedArray(imageData.data),
      },
      metadata: {
        name: file.name,
        mimeType: file.type || "image/png",
        fileSize: file.size,
        width,
        height,
        wasDownscaled,
        originalWidth: decoded.width,
        originalHeight: decoded.height,
      },
      dataUrl,
    };
  } finally {
    decoded.cleanup();
  }
}

export async function loadImageFromDataUrl(
  dataUrl: string,
  name = "Restored Image",
  mimeType = "image/png"
): Promise<LoadedImage> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const file = new File([blob], name, { type: mimeType });
  return loadImageFromFile(file);
}
