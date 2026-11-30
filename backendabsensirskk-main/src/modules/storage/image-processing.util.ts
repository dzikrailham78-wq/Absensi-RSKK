import sharp from 'sharp';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_SIDE_PX = 1280;
const JPEG_QUALITY = 80;

const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-

export function detectImageMimeFromMagicBytes(
  buffer: Buffer,
): 'image/jpeg' | 'image/png' | null {
  if (
    buffer.length >= JPEG_MAGIC.length &&
    buffer.subarray(0, 3).equals(JPEG_MAGIC)
  ) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= PNG_MAGIC.length &&
    buffer.subarray(0, 8).equals(PNG_MAGIC)
  ) {
    return 'image/png';
  }
  return null;
}

export function detectAttachmentMimeFromMagicBytes(
  buffer: Buffer,
): 'image/jpeg' | 'image/png' | 'application/pdf' | null {
  const imgMime = detectImageMimeFromMagicBytes(buffer);
  if (imgMime) return imgMime;
  if (
    buffer.length >= PDF_MAGIC.length &&
    buffer.subarray(0, 5).equals(PDF_MAGIC)
  ) {
    return 'application/pdf';
  }
  return null;
}

export async function reencodeImage(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer)
    .rotate() 
    .resize({
      width: MAX_SIDE_PX,
      height: MAX_SIDE_PX,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: JPEG_QUALITY })
    .toBuffer();
}
