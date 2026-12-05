import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import { put } from '@vercel/blob';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const ADMIN_EMAILS = new Set([
  'preciousoghene2002@gmail.com',
  'isaactimileyinn@gmail.com',
]);

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4MB decoded cap (fits Vercel's 4.5MB body limit)

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

function sendJson(res: VercelResponse, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function detectImageExtension(buffer: Buffer): { ext: 'jpg' | 'png' | 'webp'; mime: string } | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function parseDataUrlImage(dataUrl: string): { buffer: Buffer; ext: 'jpg' | 'png' | 'webp'; mime: string } | null {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) return null;
  const detected = detectImageExtension(buffer);
  if (!detected) return null;
  return { buffer, ext: detected.ext, mime: detected.mime };
}

async function verifyFirebaseAdmin(authHeader?: string): Promise<{ uid: string; email: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 5000) return null;

  const apiKey = process.env.FIREBASE_WEB_API_KEY || firebaseConfig.apiKey;
  if (!apiKey) return null;

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user?.email || !user.emailVerified) return null;
    if (!ADMIN_EMAILS.has(user.email.toLowerCase())) return null;
    return { uid: user.localId, email: user.email };
  } catch (err) {
    console.error('Firebase token verification error:', err);
    return null;
  }
}

async function parseJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total <= 6 * 1024 * 1024) {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const admin = await verifyFirebaseAdmin(req.headers.authorization);
  if (!admin) {
    return sendJson(res, 401, { error: 'Unauthorized: verified admin sign-in required.' });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return sendJson(res, 503, {
      code: 'STORAGE_NOT_CONFIGURED',
      error:
        'Cloud image storage is not connected on Vercel yet. Connect Vercel Blob in your Vercel project under Storage → Blob, then redeploy.',
    });
  }

  const body = await parseJsonBody(req);
  const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';
  const thumbnailDataUrl = typeof body.thumbnailDataUrl === 'string' ? body.thumbnailDataUrl : '';

  const parsedMain = parseDataUrlImage(imageDataUrl);
  if (!parsedMain) {
    return sendJson(res, 400, {
      error: 'Invalid main image. Only JPG, PNG, and WebP files under 4MB are allowed.',
    });
  }

  const parsedThumb = thumbnailDataUrl ? parseDataUrlImage(thumbnailDataUrl) : null;
  const id = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

  try {
    const mainBlob = await put(`uploads/img_${id}.${parsedMain.ext}`, parsedMain.buffer, {
      access: 'public',
      contentType: parsedMain.mime,
      addRandomSuffix: false,
    });

    let thumbnailUrl = mainBlob.url;
    if (parsedThumb) {
      const thumbBlob = await put(`uploads/thumb_${id}.${parsedThumb.ext}`, parsedThumb.buffer, {
        access: 'public',
        contentType: parsedThumb.mime,
        addRandomSuffix: false,
      });
      thumbnailUrl = thumbBlob.url;
    }

    return sendJson(res, 201, {
      imageUrl: mainBlob.url,
      thumbnailUrl,
      bytes: parsedMain.buffer.length,
    });
  } catch (error) {
    console.error('Vercel Blob upload failed:', error);
    return sendJson(res, 500, { error: 'Failed to store uploaded image in cloud storage.' });
  }
}
