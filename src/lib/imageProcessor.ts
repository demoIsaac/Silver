const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export interface ProcessedImagePayload {
  imageDataUrl: string;
  thumbnailDataUrl: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image "${file.name}". Please upload a valid JPG, PNG, or WebP file.`));
    };
    img.src = url;
  });
}

function resizeToDataUrl(
  img: HTMLImageElement,
  maxWidth: number,
  maxHeight: number,
  quality: number
): { dataUrl: string; width: number; height: number } {
  let { width, height } = img;
  const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
  width = Math.max(1, Math.round(width * ratio));
  height = Math.max(1, Math.round(height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image compression.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  // Prefer WebP for smaller payloads on Nigerian mobile networks; fallback to JPEG
  let dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return { dataUrl, width, height };
}

function estimateBase64Bytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.ceil((base64.length * 3) / 4);
}

export async function validateAndCompressImage(file: File): Promise<ProcessedImagePayload> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(`Unsupported format (${file.type || 'unknown'}). Please upload JPG, PNG, or WebP.`);
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 5MB limit. Please choose a smaller photo.`);
  }

  const img = await loadImageElement(file);
  const main = resizeToDataUrl(img, 1600, 1200, 0.82);
  const thumb = resizeToDataUrl(img, 480, 480, 0.76);

  return {
    imageDataUrl: main.dataUrl,
    thumbnailDataUrl: thumb.dataUrl,
    originalSize: file.size,
    compressedSize: estimateBase64Bytes(main.dataUrl),
    width: main.width,
    height: main.height,
  };
}

export async function uploadProcessedImage(
  payload: ProcessedImagePayload,
  idToken: string,
  onProgress?: (percent: number) => void
): Promise<{ imageUrl: string; thumbnailUrl: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/uploads', true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(95, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || '{}') as {
          imageUrl?: string;
          thumbnailUrl?: string;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && json.imageUrl && json.thumbnailUrl) {
          onProgress?.(100);
          resolve({ imageUrl: json.imageUrl, thumbnailUrl: json.thumbnailUrl });
        } else {
          reject(new Error(json.error || `Upload failed with status ${xhr.status}.`));
        }
      } catch {
        reject(new Error('Unexpected server response during image upload.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading image.'));
    xhr.send(
      JSON.stringify({
        imageDataUrl: payload.imageDataUrl,
        thumbnailDataUrl: payload.thumbnailDataUrl,
      })
    );
  });
}
