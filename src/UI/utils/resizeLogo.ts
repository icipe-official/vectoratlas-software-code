// Resizes and optimises logos in the browser before upload.

export const LOGO_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const LOGO_MAX_WIDTH = 400;
export const LOGO_MAX_HEIGHT = 200;
export const LOGO_MAX_UPLOAD_BYTES = 500 * 1024;
const LOGO_MAX_INPUT_BYTES = 25 * 1024 * 1024;

export interface ResizedLogo {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  resizedBytes: number;
  wasResized: boolean;
}

export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const loadImage = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be read. Try a different file.'));
    };

    img.src = url;
  });

const canvasToBlob = (
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error('The image could not be processed.')),
      type,
      quality
    )
  );

const getExtension = (type: string): string => {
  if (type === 'image/jpeg') return 'jpg';
  if (type === 'image/webp') return 'webp';
  return 'png';
};

export async function resizeLogo(file: File): Promise<ResizedLogo> {
  if (!LOGO_ACCEPTED_TYPES.includes(file.type)) {
    throw new Error('Choose a JPEG, PNG or WebP image.');
  }

  if (file.size > LOGO_MAX_INPUT_BYTES) {
    throw new Error(
      'This image is too large to process. Choose one under 25 MB.'
    );
  }

  const img = await loadImage(file);

  if (!img.naturalWidth || !img.naturalHeight) {
    throw new Error('This image has invalid dimensions.');
  }

  // Fit inside the target dimensions without changing the aspect ratio.
  const scale = Math.min(
    1,
    LOGO_MAX_WIDTH / img.naturalWidth,
    LOGO_MAX_HEIGHT / img.naturalHeight
  );

  let width = Math.max(1, Math.round(img.naturalWidth * scale));
  let height = Math.max(1, Math.round(img.naturalHeight * scale));

  // Keep the original format when possible.
  let outputType = file.type;
  let quality = 0.85;
  let blob: Blob | null = null;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser cannot process images.');
    }

    // JPEG has no transparency, so use a white background.
    // PNG and WebP retain transparency.
    if (outputType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    blob = await canvasToBlob(canvas, outputType, quality);

    // Some browsers may not support WebP canvas encoding and return PNG.
    if (blob.type !== outputType) {
      outputType = 'image/png';
      blob = await canvasToBlob(canvas, outputType, 1);
    }

    if (blob.size <= LOGO_MAX_UPLOAD_BYTES) {
      break;
    }

    if (attempt < 7) {
      width = Math.max(1, Math.round(width * 0.85));
      height = Math.max(1, Math.round(height * 0.85));

      if (outputType === 'image/jpeg' || outputType === 'image/webp') {
        quality = Math.max(0.45, quality - 0.08);
      }
    }
  }

  if (!blob || blob.size > LOGO_MAX_UPLOAD_BYTES) {
    throw new Error(
      'The optimised logo is still too large. Please choose a smaller image.'
    );
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'logo';
  const resized = new File([blob], `${baseName}.${getExtension(outputType)}`, {
    type: outputType,
  });

  return {
    file: resized,
    previewUrl: URL.createObjectURL(resized),
    width,
    height,
    originalBytes: file.size,
    resizedBytes: resized.size,
    wasResized:
      width !== img.naturalWidth ||
      height !== img.naturalHeight ||
      resized.size < file.size ||
      outputType !== file.type,
  };
}
