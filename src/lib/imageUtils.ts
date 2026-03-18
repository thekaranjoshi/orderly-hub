export const MAX_PRODUCT_IMAGE_SIZE_BYTES = 1024 * 1024;
const DEFAULT_OUTPUT_TYPE = 'image/webp';
const DEFAULT_MAX_DIMENSION = 1600;
const MIN_QUALITY = 0.45;
const QUALITY_STEP = 0.08;

const loadImage = (file: File) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };

    image.src = objectUrl;
  });

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to process image'));
        return;
      }

      resolve(blob);
    }, type, quality);
  });

export const validateProductImage = (file: File) => {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a valid image file');
  }

  if (file.size > MAX_PRODUCT_IMAGE_SIZE_BYTES) {
    throw new Error('Product image must be 1 MB or smaller');
  }
};

export const optimizeProductImage = async (file: File) => {
  validateProductImage(file);

  const image = await loadImage(file);
  const scale = Math.min(1, DEFAULT_MAX_DIMENSION / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Failed to process image');
  }

  context.drawImage(image, 0, 0, width, height);

  let quality = 0.9;
  let optimizedBlob = await canvasToBlob(canvas, DEFAULT_OUTPUT_TYPE, quality);

  while (optimizedBlob.size > MAX_PRODUCT_IMAGE_SIZE_BYTES && quality > MIN_QUALITY) {
    quality = Math.max(MIN_QUALITY, quality - QUALITY_STEP);
    optimizedBlob = await canvasToBlob(canvas, DEFAULT_OUTPUT_TYPE, quality);
  }

  if (optimizedBlob.size > MAX_PRODUCT_IMAGE_SIZE_BYTES) {
    throw new Error('Compressed image is still larger than 1 MB. Please use a smaller image.');
  }

  const extension = DEFAULT_OUTPUT_TYPE.split('/')[1] || 'webp';
  const baseName = file.name.replace(/\.[^/.]+$/, '') || 'product-image';

  return new File([optimizedBlob], `${baseName}.${extension}`, {
    type: DEFAULT_OUTPUT_TYPE,
    lastModified: Date.now(),
  });
};
