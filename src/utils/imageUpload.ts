export interface ImageCompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

/**
 * Reads an image File and compresses it client-side via <canvas> into WebP/JPEG data URL.
 */
export function compressImageFile(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    return Promise.reject(new Error('Please select a valid image file (PNG, JPG, or WebP).'));
  }

  const maxWidth = options.maxWidth ?? 960;
  const maxHeight = options.maxHeight ?? 1280;
  const quality = options.quality ?? 0.8;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webpDataUrl = canvas.toDataURL('image/webp', quality);
        resolve(
          webpDataUrl.startsWith('data:image/webp')
            ? webpDataUrl
            : canvas.toDataURL('image/jpeg', quality)
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an image File and uploads it to the given API endpoint, falling back to inline data URL.
 */
export async function uploadCompressedImage(
  file: File,
  options: ImageCompressionOptions & {
    endpoint?: string;
    headers?: Record<string, string>;
  } = {}
): Promise<string> {
  const compressedDataUrl = await compressImageFile(file, options);
  const endpoint = options.endpoint ?? '/api/upload';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      body: JSON.stringify({ dataUrl: compressedDataUrl }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (res.ok && data?.url) {
        return data.url;
      }
      if (!res.ok && data?.error) {
        throw new Error(data.error);
      }
    }
  } catch (err) {
    if (err instanceof Error && !err.message.toLowerCase().includes('fetch')) {
      throw err;
    }
  }

  return compressedDataUrl;
}
