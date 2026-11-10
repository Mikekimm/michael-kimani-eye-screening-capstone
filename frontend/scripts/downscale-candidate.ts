/**
 * REJECTED CANDIDATE, NOT USED BY THE APP. Kept only so frontend/scripts/downscale-images.mjs can rerun the
 * check that rejected it (5 of 24 decisions changed on 3000 px copies; docs/performance/downscale/README.md).
 *
 * Shrinks large photos before upload (and before they are queued offline): longest side 1024 px,
 * JPEG quality 0.85. The models see 224 px and the quality gate 256 px, so detail above 1024 px is
 * never used, it only costs upload time on slow networks.
 *
 * Photos that are already small, or that carry an EXIF rotation, are sent unchanged: the server
 * ignores EXIF orientation, so baking a rotation into the pixels would change what the models see.
 * Any failure (no canvas, a decode error) also falls back to the original file.
 */
export const MAX_SIDE = 1024;
export const JPEG_QUALITY = 0.85;

/** The size to draw at, or null when the photo is already small enough. */
export function targetSize(width: number, height: number, maxSide = MAX_SIDE): { width: number; height: number } | null {
  const longest = Math.max(width, height);
  if (longest <= maxSide) return null;
  const scale = maxSide / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** EXIF orientation of a JPEG (1 = upright); 1 when absent or not a JPEG. */
export function exifOrientation(bytes: DataView): number {
  if (bytes.byteLength < 4 || bytes.getUint16(0) !== 0xffd8) return 1;
  let offset = 2;
  while (offset + 4 <= bytes.byteLength) {
    const marker = bytes.getUint16(offset);
    const length = bytes.getUint16(offset + 2);
    if (marker === 0xffe1 && offset + 10 <= bytes.byteLength && bytes.getUint32(offset + 4) === 0x45786966) { // "Exif"
      const tiff = offset + 10;
      if (tiff + 8 > bytes.byteLength) return 1;
      const little = bytes.getUint16(tiff) === 0x4949;
      const ifd = tiff + bytes.getUint32(tiff + 4, little);
      if (ifd + 2 > bytes.byteLength) return 1;
      const entries = bytes.getUint16(ifd, little);
      for (let i = 0; i < entries; i++) {
        const entry = ifd + 2 + i * 12;
        if (entry + 10 > bytes.byteLength) return 1;
        if (bytes.getUint16(entry, little) === 0x0112) return bytes.getUint16(entry + 8, little);
      }
      return 1;
    }
    if (marker === 0xffda || (marker & 0xff00) !== 0xff00) return 1; // image data starts: no EXIF block
    offset += 2 + length;
  }
  return 1;
}

export async function prepareForUpload(file: File): Promise<File> {
  try {
    if (file.type === "image/jpeg" && exifOrientation(new DataView(await file.slice(0, 128 * 1024).arrayBuffer())) !== 1) return file;
    const bitmap = await createImageBitmap(file);
    const size = targetSize(bitmap.width, bitmap.height);
    if (!size) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg", lastModified: file.lastModified });
  } catch {
    return file;
  }
}
