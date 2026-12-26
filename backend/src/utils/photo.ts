import { HttpError } from './httpError';

// The app sends a 256 by 256 JPEG, well under this. It must also fit the JSON body limit.
export const MAX_PHOTO_BYTES = 60 * 1024;

const refuse = (message: string) => new HttpError(400, 'validation_error', message);

export function parsePhoto(value: unknown): Buffer {
  if (typeof value !== 'string') throw refuse('image must be a JPEG photo.');
  const image = Buffer.from(value, 'base64');
  if (image.length > MAX_PHOTO_BYTES) throw refuse('image is too large.');
  // Checked by content, not by the name or type the sender claims.
  if (image.length < 4 || image.readUInt16BE(0) !== 0xffd8 || image[2] !== 0xff) {
    throw refuse('image must be a JPEG photo.');
  }
  // Camera metadata can hold the place a photo was taken. The app removes it before sending.
  if (image.includes('Exif\0\0', 0, 'latin1')) throw refuse('image must not carry camera information.');
  return image;
}
