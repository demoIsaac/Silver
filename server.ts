import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const ADMIN_EMAIL = 'preciousoghene2002@gmail.com';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Simple in-memory rate limiter for contact form submissions
const contactRateMap = new Map<string, number[]>();
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_MAX_REQUESTS = 5;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (contactRateMap.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    contactRateMap.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  contactRateMap.set(ip, timestamps);
  return false;
}

const ALLOWED_SUBJECTS = new Set([
  'General Enquiry',
  'Volunteer',
  'Partnership',
  'Donation',
  'Media',
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  // JPEG magic bytes: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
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
    return 'png';
  }
  // WebP magic bytes: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function parseDataUrlImage(dataUrl: string): { buffer: Buffer; ext: 'jpg' | 'png' | 'webp' } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) return null;
  const detected = detectImageExtension(buffer);
  if (!detected) return null;
  return { buffer, ext: detected };
}

async function verifyAdminFirebaseToken(authHeader?: string): Promise<{ uid: string; email: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 5000) return null;

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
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
    if (user.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) return null;
    return { uid: user.localId, email: user.email };
  } catch (err) {
    console.error('Firebase token verification error:', err);
    return null;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Body parsing with bounded limits
  app.use(express.json({ limit: '12mb' }));

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'silver-health-awareness-initiative' });
  });

  // Safe static serving for uploaded gallery & blog media
  app.get('/uploads/:filename', (req, res) => {
    const rawName = req.params.filename || '';
    if (!/^[a-zA-Z0-9_\-]+\.(jpg|png|webp)$/.test(rawName)) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    const resolvedPath = path.resolve(UPLOADS_DIR, rawName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'File not found' });
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(resolvedPath);
  });

  // Authenticated admin image upload endpoint (compressed main image + thumbnail)
  app.post('/api/uploads', async (req, res) => {
    const admin = await verifyAdminFirebaseToken(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: verified admin sign-in required.' });
    }

    const { imageDataUrl, thumbnailDataUrl } = req.body as {
      imageDataUrl?: string;
      thumbnailDataUrl?: string;
    };

    const parsedMain = parseDataUrlImage(imageDataUrl || '');
    if (!parsedMain) {
      return res.status(400).json({
        error: 'Invalid main image. Only JPG, PNG, and WebP files under 5MB are allowed.',
      });
    }

    const parsedThumb = thumbnailDataUrl ? parseDataUrlImage(thumbnailDataUrl) : null;
    const id = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const mainFilename = `img_${id}.${parsedMain.ext}`;
    const mainPath = path.resolve(UPLOADS_DIR, mainFilename);
    if (!mainPath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(403).json({ error: 'Invalid storage path.' });
    }

    try {
      await fs.promises.writeFile(mainPath, parsedMain.buffer);
      let thumbnailUrl = `/uploads/${mainFilename}`;

      if (parsedThumb) {
        const thumbFilename = `thumb_${id}.${parsedThumb.ext}`;
        const thumbPath = path.resolve(UPLOADS_DIR, thumbFilename);
        if (thumbPath.startsWith(UPLOADS_DIR + path.sep)) {
          await fs.promises.writeFile(thumbPath, parsedThumb.buffer);
          thumbnailUrl = `/uploads/${thumbFilename}`;
        }
      }

      return res.status(201).json({
        imageUrl: `/uploads/${mainFilename}`,
        thumbnailUrl,
        bytes: parsedMain.buffer.length,
      });
    } catch (error) {
      console.error('Upload save failed:', error);
      return res.status(500).json({ error: 'Failed to store uploaded image.' });
    }
  });

  // Contact form server validation, spam check, rate limiting, and optional email notifications
  app.post('/api/contact/notify', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      return res.status(429).json({
        error: 'Too many messages sent recently. Please wait 15 minutes or reach us via WhatsApp.',
      });
    }

    const { name, email, phone, subject, message, websiteHoneypot, turnstileToken } = req.body as {
      name?: string;
      email?: string;
      phone?: string;
      subject?: string;
      message?: string;
      websiteHoneypot?: string;
      turnstileToken?: string;
    };

    // Honeypot spam trap
    if (typeof websiteHoneypot === 'string' && websiteHoneypot.trim().length > 0) {
      return res.status(200).json({ ok: true, notified: false });
    }

    // Optional Cloudflare Turnstile verification if secret is configured
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
    if (turnstileSecret) {
      if (!turnstileToken) {
        return res.status(400).json({ error: 'Please complete the spam verification check.' });
      }
      try {
        const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            secret: turnstileSecret,
            response: turnstileToken,
            remoteip: clientIp,
          }),
        });
        const verifyData = (await verifyRes.json()) as { success?: boolean };
        if (!verifyData.success) {
          return res.status(400).json({ error: 'Spam verification failed. Please try again.' });
        }
      } catch (err) {
        console.error('Turnstile check failed:', err);
        return res.status(502).json({ error: 'Could not verify spam protection right now.' });
      }
    }

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';

    if (cleanName.length < 2 || cleanName.length > 120) {
      return res.status(400).json({ error: 'Please provide your full name (2–120 characters).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (cleanPhone.length > 40) {
      return res.status(400).json({ error: 'Phone number is too long.' });
    }
    if (!ALLOWED_SUBJECTS.has(cleanSubject)) {
      return res.status(400).json({ error: 'Please choose a valid subject.' });
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 4000) {
      return res.status(400).json({ error: 'Please enter a message between 10 and 4000 characters.' });
    }

    let emailSent = false;
    const resendKey = process.env.RESEND_API_KEY;
    const recipient = process.env.CONTACT_RECIPIENT_EMAIL || 'info@silverhealthawareness.com';
    const fromAddress =
      process.env.EMAIL_FROM || 'Silver Health Awareness Initiative <no-reply@silverhealthawareness.com>';

    if (resendKey) {
      try {
        // 1. Notify organization inbox
        const notifyRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [recipient],
            reply_to: cleanEmail,
            subject: `[SHAI Contact: ${cleanSubject}] Message from ${cleanName}`,
            html: `
              <div style="font-family: Arial, sans-serif; color: #1F2A5C; line-height: 1.6;">
                <h2 style="margin-bottom: 12px;">New Website Enquiry (${escapeHtml(cleanSubject)})</h2>
                <p><strong>Full Name:</strong> ${escapeHtml(cleanName)}</p>
                <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
                <p><strong>Phone:</strong> ${escapeHtml(cleanPhone || 'Not provided')}</p>
                <p><strong>Subject:</strong> ${escapeHtml(cleanSubject)}</p>
                <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 16px 0;" />
                <p style="white-space: pre-wrap;">${escapeHtml(cleanMessage)}</p>
              </div>
            `,
          }),
        });

        // 2. Auto-reply confirmation to sender
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [cleanEmail],
            subject: 'Thank you for contacting Silver Health Awareness Initiative',
            html: `
              <div style="font-family: Arial, sans-serif; color: #1F2A5C; line-height: 1.6;">
                <h2>Thank you for reaching out, ${escapeHtml(cleanName)}</h2>
                <p>We have received your message regarding <strong>${escapeHtml(cleanSubject)}</strong>. A member of the Silver Health Awareness Initiative team will respond as soon as possible.</p>
                <p>If your enquiry is urgent, you can call or message us on WhatsApp at <strong>+234 808 978 9457</strong>.</p>
                <p style="margin-top: 24px;">Warm regards,<br /><strong>Silver Health Awareness Initiative</strong><br />www.silverhealthawareness.com</p>
              </div>
            `,
          }),
        });

        emailSent = notifyRes.ok;
      } catch (err) {
        console.error('Resend notification failed:', err);
      }
    }

    return res.status(200).json({
      ok: true,
      notified: emailSent,
    });
  });

  // SEO: robots.txt
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        `Sitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml`,
      ].join('\n')
    );
  });

  // SEO: sitemap.xml
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const staticPaths = [
      '/',
      '/about',
      '/gallery',
      '/blog',
      '/blog/why-early-detection-saves-lives',
      '/blog/understanding-blood-pressure-know-your-numbers',
      '/blog/nutrition-for-children-building-healthy-habits-early',
      '/contact',
      '/privacy',
    ];
    const lastmod = new Date().toISOString().split('T')[0];
    const urls = staticPaths
      .map(
        (p) => `  <url>\n    <loc>${baseUrl}${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${p === '/' || p === '/blog' ? 'weekly' : 'monthly'}</changefreq>\n  </url>`
      )
      .join('\n');

    res.type('application/xml');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
    );
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Silver Health Awareness Initiative server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
