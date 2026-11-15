// Runs in the browser only. Shrinks large images before they are uploaded,
// so visitors are not asked to download multi-megabyte pictures.

const KEEP_AS_IS_BYTES = 400 * 1024; // small files that already fit are left untouched

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

// Returns the original file when no change is needed or anything goes wrong,
// so an upload is never blocked by this step.
export async function prepareImageForUpload(
  file: File,
  maxSide: number,
  quality = 0.85
): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }

  const longest = Math.max(bitmap.width, bitmap.height);
  const needsResize = longest > maxSide;

  if (!needsResize && file.size <= KEEP_AS_IS_BYTES) {
    bitmap.close();
    return file;
  }

  const scale = needsResize ? maxSide / longest : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }

  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  // WebP is smaller than JPEG. Some browsers cannot create it, so fall back.
  let blob = await canvasToBlob(canvas, "image/webp", quality);
  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", quality);
  }
  if (!blob) return file;

  // If nothing was resized and the new file is not smaller, keep the original.
  if (!needsResize && blob.size >= file.size) return file;

  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${baseName}.${extension}`, { type: blob.type });
}