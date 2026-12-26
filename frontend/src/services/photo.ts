// Shrinks a picked photo to a small square JPEG before it is sent. Drawing it on a canvas
// also drops the camera's metadata, including where the photo was taken.
export const PHOTO_SIZE = 256;
export const MAX_PICKED_BYTES = 5 * 1024 * 1024;
const MAX_SENT_BYTES = 60 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// The largest centred square of a picture.
export function centreSquare(width: number, height: number) {
  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, side };
}

export function pickedPhotoProblem(file: { type: string; size: number }): string | undefined {
  if (!PHOTO_TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP picture.';
  if (file.size > MAX_PICKED_BYTES) return 'That picture is over 5 MB. Choose a smaller one.';
  return undefined;
}

// Returns the JPEG as base64 text.
export async function preparePhoto(file: File): Promise<string> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  canvas.width = PHOTO_SIZE;
  canvas.height = PHOTO_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot prepare pictures.');
  // JPEG has no transparency.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
  const { x, y, side } = centreSquare(picture.width, picture.height);
  context.drawImage(picture, x, y, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  picture.close();
  for (let quality = 0.9; quality > 0.3; quality -= 0.15) {
    const data = canvas.toDataURL('image/jpeg', quality).split(',')[1] ?? '';
    if ((data.length * 3) / 4 <= MAX_SENT_BYTES) return data;
  }
  throw new Error('That picture could not be made small enough.');
}
