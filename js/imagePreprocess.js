const OCR_TARGET_WIDTH = 1600;
const THUMBNAIL_WIDTH = 160;

export function resizeCanvas(sourceCanvas, targetWidth) {
  const targetHeight = Math.round(sourceCanvas.height * (targetWidth / sourceCanvas.width));
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  canvas.getContext('2d').drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);
  return canvas;
}

export function grayscale(canvas) {
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const gray = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = gray;
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

export function preprocessForOcr(sourceCanvas) {
  return grayscale(resizeCanvas(sourceCanvas, OCR_TARGET_WIDTH));
}

export function makeThumbnail(sourceCanvas) {
  return resizeCanvas(sourceCanvas, THUMBNAIL_WIDTH).toDataURL('image/png');
}

export async function loadImageAsCanvas(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}
