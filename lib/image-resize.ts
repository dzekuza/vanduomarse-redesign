/**
 * Browser-only: re-encodes a photo that will be public. Drawing it on a canvas drops its metadata (GPS place, device),
 * so unlike `resizeImage` this never falls back to the original file: null means the browser could not read it.
 * Safari cannot write WebP from a canvas, so it gets JPEG.
 */
export async function reencodePhoto(file: File, maxSide = 1600, quality = 0.82): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    for (const [type, ext] of [["image/webp", "webp"], ["image/jpeg", "jpg"]] as const) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
      if (blob?.type === type) return new File([blob], `nuotrauka.${ext}`, { type });
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Browser-only: shrinks a photo to fit `maxSide` and re-encodes it as WebP, so
 * uploads stay small (server actions accept a few MB) and pages load fast.
 * Falls back to the original file when the browser can't decode or encode it.
 */
export async function resizeImage(file: File, maxSide = 1600, quality = 0.82): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (!blob || blob.type !== "image/webp") return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}
