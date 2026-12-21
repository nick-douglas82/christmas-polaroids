import { cropRectangle, defaultCrop, type Crop } from './layout';

export type Photo = {
  id: string;
  name: string;
  source: HTMLImageElement;
  url: string;
  crop: Crop;
};

export async function loadPhoto(file: File): Promise<Photo> {
  const url = URL.createObjectURL(file);
  const source = new Image();
  try {
    source.src = url;
    await source.decode();
    if (!source.naturalWidth || !source.naturalHeight) throw new Error('Empty image');
    return { id: crypto.randomUUID(), name: file.name, source, url, crop: defaultCrop() };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function drawCrop(canvas: HTMLCanvasElement, photo: Photo) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not supported in this browser.');
  const crop = cropRectangle(photo.source.naturalWidth, photo.source.naturalHeight, photo.crop);
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(photo.source, crop.left, crop.top, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
}

export async function photoBytes(photo: Photo): Promise<Uint8Array> {
  const crop = cropRectangle(photo.source.naturalWidth, photo.source.naturalHeight, photo.crop);
  const size = Math.max(1, Math.min(1600, Math.floor(crop.width)));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  drawCrop(canvas, photo);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error('Could not render photo.')), 'image/jpeg', 0.96);
  });
  return new Uint8Array(await blob.arrayBuffer());
}
