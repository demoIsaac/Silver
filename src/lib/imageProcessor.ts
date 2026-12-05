import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './firebase';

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
      reject(
        new Error(
          `Could not decode image "${file.name}". Please upload a valid JPG, PNG, or WebP file.`
        )
      );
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

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: 'webp' | 'jpg' | 'png' } {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/^data:(image\/[a-z+]+);base64$/i);
  const mime = mimeMatch?.[1] || 'image/webp';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
  return { blob: new Blob([bytes], { type: mime }), ext };
}

export async function validateAndCompressImage(file: File): Promise<ProcessedImagePayload> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(
      `Unsupported format (${file.type || 'unknown'}). Please upload JPG, PNG, or WebP.`
    );
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 5MB limit. Please choose a smaller photo.`);
  }

  const img = await loadImageElement(file);
  let main = resizeToDataUrl(img, 1600, 1200, 0.82);
  // Keep payload well below serverless request limits (4.5MB on Vercel)
  if (main.dataUrl.length > 2_600_000) {
    main = resizeToDataUrl(img, 1280, 960, 0.72);
  }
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

interface ApiUploadAttemptResult {
  status: 'ok' | 'fallback' | 'error';
  imageUrl?: string;
  thumbnailUrl?: string;
  error?: string;
}

function tryServerApiUpload(
  payload: ProcessedImagePayload,
  idToken: string,
  onProgress?: (percent: number) => void
): Promise<ApiUploadAttemptResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/uploads', true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(90, Math.round((event.loaded / event.total) * 90)));
      }
    };

    xhr.onload = () => {
      const contentType = xhr.getResponseHeader('content-type') || '';
      if (xhr.status === 404 || !contentType.includes('application/json')) {
        resolve({ status: 'fallback' });
        return;
      }

      try {
        const json = JSON.parse(xhr.responseText || '{}') as {
          imageUrl?: string;
          thumbnailUrl?: string;
          code?: string;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && json.imageUrl && json.thumbnailUrl) {
          onProgress?.(100);
          resolve({
            status: 'ok',
            imageUrl: json.imageUrl,
            thumbnailUrl: json.thumbnailUrl,
          });
          return;
        }
        if (xhr.status === 503 && json.code === 'STORAGE_NOT_CONFIGURED') {
          resolve({ status: 'fallback', error: json.error });
          return;
        }
        resolve({
          status: 'error',
          error: json.error || `Upload failed with status ${xhr.status}.`,
        });
      } catch {
        resolve({ status: 'fallback' });
      }
    };

    xhr.onerror = () => resolve({ status: 'fallback' });
    xhr.send(
      JSON.stringify({
        imageDataUrl: payload.imageDataUrl,
        thumbnailDataUrl: payload.thumbnailDataUrl,
      })
    );
  });
}

async function tryCloudinaryUpload(
  payload: ProcessedImagePayload,
  onProgress?: (percent: number) => void
): Promise<{ imageUrl: string; thumbnailUrl: string } | null> {
  const cloudName = String(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = String(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
  if (!cloudName || !uploadPreset || !/^[a-zA-Z0-9_-]+$/.test(cloudName)) {
    return null;
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
  const uploadSingle = async (dataUrl: string): Promise<string> => {
    const form = new FormData();
    form.append('file', dataUrl);
    form.append('upload_preset', uploadPreset);
    form.append('folder', 'silverhealth');
    const res = await fetch(endpoint, { method: 'POST', body: form });
    const data = (await res.json().catch(() => ({}))) as {
      secure_url?: string;
      error?: { message?: string };
    };
    if (!res.ok || !data.secure_url) {
      throw new Error(data.error?.message || 'Cloudinary image upload failed.');
    }
    return data.secure_url;
  };

  onProgress?.(35);
  const imageUrl = await uploadSingle(payload.imageDataUrl);
  onProgress?.(75);
  const thumbnailUrl = await uploadSingle(payload.thumbnailDataUrl);
  onProgress?.(100);
  return { imageUrl, thumbnailUrl };
}

async function tryFirebaseStorageUpload(
  payload: ProcessedImagePayload,
  onProgress?: (percent: number) => void
): Promise<{ imageUrl: string; thumbnailUrl: string }> {
  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const main = dataUrlToBlob(payload.imageDataUrl);
  const thumb = dataUrlToBlob(payload.thumbnailDataUrl);

  const uploadBlob = (
    storagePath: string,
    blob: Blob,
    startPct: number,
    endPct: number
  ): Promise<string> =>
    new Promise((resolve, reject) => {
      const storageRef = ref(storage, storagePath);
      const task = uploadBytesResumable(storageRef, blob, {
        contentType: blob.type,
        cacheControl: 'public, max-age=31536000',
      });
      task.on(
        'state_changed',
        (snapshot) => {
          if (snapshot.totalBytes > 0 && onProgress) {
            const ratio = snapshot.bytesTransferred / snapshot.totalBytes;
            onProgress(Math.round(startPct + ratio * (endPct - startPct)));
          }
        },
        (err) => reject(err),
        async () => {
          try {
            const url = await getDownloadURL(task.snapshot.ref);
            resolve(url);
          } catch (err) {
            reject(err);
          }
        }
      );
    });

  const imageUrl = await uploadBlob(`uploads/img_${id}.${main.ext}`, main.blob, 15, 70);
  const thumbnailUrl = await uploadBlob(`uploads/thumb_${id}.${thumb.ext}`, thumb.blob, 70, 100);
  return { imageUrl, thumbnailUrl };
}

export async function uploadProcessedImage(
  payload: ProcessedImagePayload,
  idToken: string,
  onProgress?: (percent: number) => void
): Promise<{ imageUrl: string; thumbnailUrl: string }> {
  // 1. Primary: /api/uploads (local Express server in dev/Node hosts, or Vercel Blob on Vercel)
  const apiAttempt = await tryServerApiUpload(payload, idToken, onProgress);
  if (apiAttempt.status === 'ok' && apiAttempt.imageUrl && apiAttempt.thumbnailUrl) {
    return { imageUrl: apiAttempt.imageUrl, thumbnailUrl: apiAttempt.thumbnailUrl };
  }
  if (apiAttempt.status === 'error') {
    throw new Error(apiAttempt.error || 'Image upload failed.');
  }

  // 2. Optional Cloudinary direct upload if configured via Vercel env vars
  const cloudinaryResult = await tryCloudinaryUpload(payload, onProgress);
  if (cloudinaryResult) {
    return cloudinaryResult;
  }

  // 3. Fallback: Firebase Cloud Storage (if enabled on the Firebase project)
  try {
    return await tryFirebaseStorageUpload(payload, onProgress);
  } catch {
    throw new Error(
      'Cloud image storage is not connected yet. In Vercel, open Storage → Create Database → Blob and redeploy (or set VITE_CLOUDINARY_CLOUD_NAME + VITE_CLOUDINARY_UPLOAD_PRESET, or paste an image URL).'
    );
  }
}
