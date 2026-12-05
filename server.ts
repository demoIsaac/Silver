import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import {
  BLOG_CATEGORIES,
  DEFAULT_ORGANIZATION_CONFIG,
  GALLERY_CATEGORIES,
  type BlogCategory,
  type GalleryCategory,
  type OrganizationConfig,
} from './src/config/organization.ts';
import { SEED_BLOG_POSTS, SEED_GALLERY_ITEMS } from './src/lib/seedData.ts';
import type {
  BlogPost,
  ContactMessage,
  GalleryItem,
  NewsletterSubscriber,
  PostStatus,
} from './src/types/content.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const DATA_DIR = path.resolve(__dirname, 'data');
const ADMIN_EMAILS = new Set([
  'preciousoghene2002@gmail.com',
  'isaactimileyinn@gmail.com',
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 32
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function resolveDataFile(filename: string): string {
  const resolved = path.resolve(DATA_DIR, filename);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path');
  }
  return resolved;
}

const ADMIN_AUTH_FILE = resolveDataFile('admin-auth.json');
const CMS_STORE_FILE = resolveDataFile('cms-store.json');

// Revoked session token IDs (cleared automatically on restart alongside ephemeral secret)
const revokedTokenIds = new Set<string>();

// In-memory rate limiters
const contactRateMap = new Map<string, number[]>();
const authRateMap = new Map<string, number[]>();
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const CONTACT_RATE_MAX = 5;
const AUTH_RATE_MAX = 10;

function checkRateLimit(map: Map<string, number[]>, ip: string, maxRequests: number): boolean {
  const now = Date.now();
  const timestamps = (map.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= maxRequests) {
    map.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  map.set(ip, timestamps);
  return false;
}

const ALLOWED_SUBJECTS = new Set<ContactMessage['subject']>([
  'General Enquiry',
  'Volunteer',
  'Partnership',
  'Donation',
  'Media',
]);
const ALLOWED_BLOG_CATEGORIES = new Set<string>(BLOG_CATEGORIES);
const ALLOWED_GALLERY_CATEGORIES = new Set<string>(GALLERY_CATEGORIES);
const ALLOWED_POST_STATUSES = new Set<PostStatus>(['draft', 'published', 'scheduled']);

interface ClaimedAdminRecord {
  username: string;
  salt: string;
  passwordHash: string;
  claimedAt: string;
}

interface CmsStore {
  hasContent: boolean;
  updatedAt: string;
  settings: OrganizationConfig | null;
  settingsUpdatedAt: string | null;
  posts: BlogPost[];
  gallery: GalleryItem[];
  messages: ContactMessage[];
  subscribers: NewsletterSubscriber[];
}

const DEFAULT_CMS_STORE: CmsStore = {
  hasContent: false,
  updatedAt: '',
  settings: null,
  settingsUpdatedAt: null,
  posts: [],
  gallery: [],
  messages: [],
  subscribers: [],
};

function readCmsStore(): CmsStore {
  try {
    if (!fs.existsSync(CMS_STORE_FILE)) {
      return { ...DEFAULT_CMS_STORE, posts: [], gallery: [], messages: [], subscribers: [] };
    }
    const raw = fs.readFileSync(CMS_STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CmsStore>;
    return {
      hasContent: Boolean(parsed.hasContent),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      settings: parsed.settings ?? null,
      settingsUpdatedAt:
        typeof parsed.settingsUpdatedAt === 'string' ? parsed.settingsUpdatedAt : null,
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    };
  } catch (err) {
    console.error('Failed to read CMS store:', err);
    return { ...DEFAULT_CMS_STORE, posts: [], gallery: [], messages: [], subscribers: [] };
  }
}

function writeCmsStore(store: CmsStore): void {
  const tmpPath = resolveDataFile(`cms-store.${crypto.randomBytes(4).toString('hex')}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, CMS_STORE_FILE);
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const envUser = process.env.ADMIN_USERNAME?.trim();
  const envPass = process.env.ADMIN_PASSWORD;
  if (envUser && envPass && envPass.length > 0) {
    return { username: envUser, password: envPass };
  }
  return null;
}

function readClaimedAdmin(): ClaimedAdminRecord | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ClaimedAdminRecord>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.passwordHash === 'string'
    ) {
      return {
        username: parsed.username,
        salt: parsed.salt,
        passwordHash: parsed.passwordHash,
        claimedAt: typeof parsed.claimedAt === 'string' ? parsed.claimedAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPasswordScrypt(password: string, saltHex: string, storedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, saltHex, 64);
    const expected = Buffer.from(storedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function signAdminSessionToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payloadObj = {
    u: username,
    exp: expiresAt,
    jti: crypto.randomBytes(16).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return { token: `shai.${payloadB64}.${sig}`, expiresAt };
}

function verifyServerAdminToken(
  token: string
): { username: string; jti: string; expiresAt: number } | null {
  if (!token.startsWith('shai.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      u?: string;
      exp?: number;
      jti?: string;
    };
    if (
      typeof parsed.u !== 'string' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.jti !== 'string'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (revokedTokenIds.has(parsed.jti)) return null;
    return { username: parsed.u, jti: parsed.jti, expiresAt: parsed.exp };
  } catch {
    return null;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeSafeUrl(raw: unknown, maxLength = 2000): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, maxLength);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function sanitizeServerHtml(html: string): string {
  return html
    .replace(/<\s*(script|iframe|object|embed|style|link|meta|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|style|link|meta|form)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*(javascript|vbscript|data):[^'"]*\2/gi, '$1="#"');
}

function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 160);
}

function isValidDocId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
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
    return 'png';
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function parseDataUrlImage(
  dataUrl: string
): { buffer: Buffer; ext: 'jpg' | 'png' | 'webp' } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) return null;
  const detected = detectImageExtension(buffer);
  if (!detected) return null;
  return { buffer, ext: detected };
}

async function verifyAdminFirebaseToken(
  idToken: string
): Promise<{ uid: string; email: string } | null> {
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
    if (!ADMIN_EMAILS.has(user.email.toLowerCase())) return null;
    return { uid: user.localId, email: user.email };
  } catch (err) {
    console.error('Firebase token verification error:', err);
    return null;
  }
}

async function verifyAdminRequest(
  authHeader?: string
): Promise<{ actor: string; method: 'credentials' | 'firebase'; jti?: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  if (token.startsWith('shai.')) {
    const session = verifyServerAdminToken(token);
    if (!session) return null;
    return { actor: session.username, method: 'credentials', jti: session.jti };
  }

  const fbAdmin = await verifyAdminFirebaseToken(token);
  if (fbAdmin) {
    return { actor: fbAdmin.email, method: 'firebase' };
  }
  return null;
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

  // ---------------------------------------------------------------------------
  // Admin Username & Password Authentication Endpoints
  // ---------------------------------------------------------------------------

  app.get('/api/admin/auth-status', (_req, res) => {
    const hasEnv = Boolean(getEnvAdminCredentials());
    const hasClaimed = Boolean(readClaimedAdmin());
    return res.json({
      mode: hasEnv || hasClaimed ? 'login' : 'setup_required',
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (checkRateLimit(authRateMap, clientIp, AUTH_RATE_MAX)) {
      return res
        .status(429)
        .json({ error: 'Too many authentication attempts. Please wait 15 minutes and try again.' });
    }

    if (getEnvAdminCredentials() || readClaimedAdmin()) {
      return res.status(403).json({
        error: 'Admin credentials are already configured. Please sign in with your username and password.',
      });
    }

    const { username, password } = req.body as { username?: unknown; password?: unknown };
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(cleanUsername)) {
      return res.status(400).json({
        error: 'Username must be 3–50 characters using letters, numbers, dots, underscores, or hyphens.',
      });
    }
    if (cleanPassword.length < 8 || cleanPassword.length > 128) {
      return res.status(400).json({
        error: 'Password must be between 8 and 128 characters.',
      });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPasswordScrypt(cleanPassword, salt);
    const record: ClaimedAdminRecord = {
      username: cleanUsername.toLowerCase(),
      salt,
      passwordHash,
      claimedAt: new Date().toISOString(),
    };

    try {
      // Atomic exclusive file creation prevents concurrent setup races
      fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
        flag: 'wx',
      });
    } catch {
      return res.status(403).json({
        error: 'Admin credentials have already been set up. Please sign in.',
      });
    }

    const session = signAdminSessionToken(record.username);
    return res.status(201).json({
      token: session.token,
      username: record.username,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (checkRateLimit(authRateMap, clientIp, AUTH_RATE_MAX)) {
      return res
        .status(429)
        .json({ error: 'Too many sign-in attempts. Please wait 15 minutes and try again.' });
    }

    const { username, password } = req.body as { username?: unknown; password?: unknown };
    const cleanUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!cleanUsername || !cleanPassword || cleanUsername.length > 80 || cleanPassword.length > 128) {
      return res.status(400).json({ error: 'Please enter both username and password.' });
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const userOk = constantTimeStringMatch(cleanUsername, envCreds.username.toLowerCase());
      const passOk = constantTimeStringMatch(cleanPassword, envCreds.password);
      if (!userOk || !passOk) {
        return res.status(401).json({ error: 'Invalid username or password.' });
      }
      const session = signAdminSessionToken(envCreds.username.toLowerCase());
      return res.status(200).json({
        token: session.token,
        username: envCreds.username.toLowerCase(),
        expiresAt: session.expiresAt,
      });
    }

    const claimed = readClaimedAdmin();
    if (!claimed) {
      return res.status(409).json({
        error: 'Admin credentials have not been set up yet. Please complete first-time setup.',
      });
    }

    const userOk = constantTimeStringMatch(cleanUsername, claimed.username.toLowerCase());
    const passOk = verifyPasswordScrypt(cleanPassword, claimed.salt, claimed.passwordHash);
    if (!userOk || !passOk) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const session = signAdminSessionToken(claimed.username);
    return res.status(200).json({
      token: session.token,
      username: claimed.username,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/logout', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (admin?.jti) {
      revokedTokenIds.add(admin.jti);
    }
    return res.status(200).json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Public Content Read & Newsletter Endpoints
  // ---------------------------------------------------------------------------

  app.get('/api/content/public', (_req, res) => {
    const store = readCmsStore();
    const now = Date.now();
    const publicPosts = store.posts
      .filter((p) => {
        if (p.status === 'published') return true;
        if (p.status === 'scheduled' && new Date(p.publishedAt).getTime() <= now) return true;
        return false;
      })
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    const publicGallery = store.gallery
      .filter((g) => g.published)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return res.json({
      hasContent: store.hasContent,
      updatedAt: store.updatedAt,
      settings: store.settings,
      settingsUpdatedAt: store.settingsUpdatedAt,
      posts: publicPosts,
      gallery: publicGallery,
    });
  });

  app.post('/api/newsletter', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (checkRateLimit(contactRateMap, clientIp, CONTACT_RATE_MAX)) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    const { email } = req.body as { email?: unknown };
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase().slice(0, 160) : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const store = readCmsStore();
    if (!store.subscribers.some((s) => s.email.toLowerCase() === cleanEmail)) {
      store.subscribers.unshift({
        id: `sub-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        email: cleanEmail,
        createdAt: new Date().toISOString(),
      });
      writeCmsStore(store);
    }
    return res.status(201).json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Protected Admin CMS Endpoints
  // ---------------------------------------------------------------------------

  app.get('/api/admin/data', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const store = readCmsStore();
    return res.json(store);
  });

  app.post('/api/admin/seed', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const store = readCmsStore();
    const nowIso = new Date().toISOString();
    if (store.posts.length === 0) {
      store.posts = SEED_BLOG_POSTS.map((p) => ({
        ...p,
        isSeeded: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      }));
    }
    if (store.gallery.length === 0) {
      store.gallery = SEED_GALLERY_ITEMS.map((g) => ({
        ...g,
        isSeeded: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      }));
    }
    if (!store.settings) {
      store.settings = { ...DEFAULT_ORGANIZATION_CONFIG };
      store.settingsUpdatedAt = nowIso;
    }
    store.hasContent = true;
    store.updatedAt = nowIso;
    writeCmsStore(store);
    return res.status(200).json(store);
  });

  app.put('/api/admin/settings', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const body = (req.body || {}) as Partial<OrganizationConfig>;
    const str = (v: unknown, fallback: string, max: number) =>
      typeof v === 'string' ? v.trim().slice(0, max) : fallback;
    const num = (v: unknown, fallback: number) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.min(100000000, Math.round(n)) : fallback;
    };

    const nextSettings: OrganizationConfig = {
      ...DEFAULT_ORGANIZATION_CONFIG,
      phone: str(body.phone, DEFAULT_ORGANIZATION_CONFIG.phone, 40) || DEFAULT_ORGANIZATION_CONFIG.phone,
      whatsappNumber:
        str(body.whatsappNumber, DEFAULT_ORGANIZATION_CONFIG.whatsappNumber, 30).replace(/[^0-9]/g, '') ||
        DEFAULT_ORGANIZATION_CONFIG.whatsappNumber,
      email: str(body.email, DEFAULT_ORGANIZATION_CONFIG.email, 160) || DEFAULT_ORGANIZATION_CONFIG.email,
      website:
        str(body.website, DEFAULT_ORGANIZATION_CONFIG.website, 160) || DEFAULT_ORGANIZATION_CONFIG.website,
      address: str(body.address, DEFAULT_ORGANIZATION_CONFIG.address, 300),
      workingHours: str(body.workingHours, DEFAULT_ORGANIZATION_CONFIG.workingHours, 200),
      facebookUrl: sanitizeSafeUrl(body.facebookUrl, 300) || DEFAULT_ORGANIZATION_CONFIG.facebookUrl,
      instagramUrl: sanitizeSafeUrl(body.instagramUrl, 300) || DEFAULT_ORGANIZATION_CONFIG.instagramUrl,
      twitterUrl: sanitizeSafeUrl(body.twitterUrl, 300) || DEFAULT_ORGANIZATION_CONFIG.twitterUrl,
      linkedinUrl: sanitizeSafeUrl(body.linkedinUrl, 300) || DEFAULT_ORGANIZATION_CONFIG.linkedinUrl,
      impactMembersReached: num(
        body.impactMembersReached,
        DEFAULT_ORGANIZATION_CONFIG.impactMembersReached
      ),
      impactScreenings: num(body.impactScreenings, DEFAULT_ORGANIZATION_CONFIG.impactScreenings),
      impactChildrenReached: num(
        body.impactChildrenReached,
        DEFAULT_ORGANIZATION_CONFIG.impactChildrenReached
      ),
      impactPartnersVolunteers: num(
        body.impactPartnersVolunteers,
        DEFAULT_ORGANIZATION_CONFIG.impactPartnersVolunteers
      ),
      logoUrl: sanitizeSafeUrl(body.logoUrl, 2000) || DEFAULT_ORGANIZATION_CONFIG.logoUrl,
      heroImageUrl:
        sanitizeSafeUrl(body.heroImageUrl, 2000) || DEFAULT_ORGANIZATION_CONFIG.heroImageUrl,
      aboutImageUrl:
        sanitizeSafeUrl(body.aboutImageUrl, 2000) || DEFAULT_ORGANIZATION_CONFIG.aboutImageUrl,
      teamPhoto1: sanitizeSafeUrl(body.teamPhoto1, 2000),
      teamPhoto2: sanitizeSafeUrl(body.teamPhoto2, 2000),
      teamPhoto3: sanitizeSafeUrl(body.teamPhoto3, 2000),
      teamPhoto4: sanitizeSafeUrl(body.teamPhoto4, 2000),
    };

    const store = readCmsStore();
    const nowIso = new Date().toISOString();
    store.settings = nextSettings;
    store.settingsUpdatedAt = nowIso;
    store.updatedAt = nowIso;
    writeCmsStore(store);
    return res.status(200).json({ settings: nextSettings, settingsUpdatedAt: nowIso });
  });

  app.post('/api/admin/posts', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const body = (req.body || {}) as Partial<BlogPost> & { existingId?: string };
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
    const excerpt = typeof body.excerpt === 'string' ? body.excerpt.trim().slice(0, 600) : '';
    const content =
      typeof body.content === 'string' ? sanitizeServerHtml(body.content).slice(0, 60000) : '';

    if (title.length < 2 || excerpt.length < 1 || content.length < 1) {
      return res.status(400).json({ error: 'Title, excerpt, and article content are required.' });
    }

    const category: BlogCategory =
      typeof body.category === 'string' && ALLOWED_BLOG_CATEGORIES.has(body.category)
        ? (body.category as BlogCategory)
        : 'Preventive Health';
    const status: PostStatus =
      typeof body.status === 'string' && ALLOWED_POST_STATUSES.has(body.status as PostStatus)
        ? (body.status as PostStatus)
        : 'draft';
    const slug = slugifyText(typeof body.slug === 'string' && body.slug ? body.slug : title) || `post-${Date.now()}`;
    const tags = Array.isArray(body.tags)
      ? body.tags
          .map((t) => String(t).trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 10)
      : [];

    const store = readCmsStore();
    const nowIso = new Date().toISOString();
    if (!store.hasContent && store.posts.length === 0) {
      store.posts = SEED_BLOG_POSTS.map((p) => ({ ...p, isSeeded: false }));
    }

    const requestedId =
      typeof body.existingId === 'string' && isValidDocId(body.existingId)
        ? body.existingId
        : `post-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    const existingIdx = store.posts.findIndex((p) => p.id === requestedId);
    const savedPost: BlogPost = {
      id: requestedId,
      title,
      slug,
      excerpt,
      content,
      featuredImage: sanitizeSafeUrl(body.featuredImage, 2000),
      category,
      tags,
      author:
        (typeof body.author === 'string' ? body.author.trim().slice(0, 120) : '') ||
        'Silver Health Team',
      authorRole: typeof body.authorRole === 'string' ? body.authorRole.trim().slice(0, 120) : '',
      status,
      featured: Boolean(body.featured),
      metaTitle:
        (typeof body.metaTitle === 'string' ? body.metaTitle.trim().slice(0, 160) : '') ||
        title.slice(0, 160),
      metaDescription:
        (typeof body.metaDescription === 'string'
          ? body.metaDescription.trim().slice(0, 320)
          : '') || excerpt.slice(0, 320),
      publishedAt:
        typeof body.publishedAt === 'string' && body.publishedAt.trim()
          ? body.publishedAt.trim().slice(0, 64)
          : nowIso,
      createdAt: existingIdx >= 0 ? store.posts[existingIdx].createdAt || nowIso : nowIso,
      updatedAt: nowIso,
    };

    if (existingIdx >= 0) {
      store.posts[existingIdx] = savedPost;
    } else {
      store.posts.unshift(savedPost);
    }
    store.hasContent = true;
    store.updatedAt = nowIso;
    writeCmsStore(store);
    return res.status(existingIdx >= 0 ? 200 : 201).json(savedPost);
  });

  app.delete('/api/admin/posts/:id', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const postId = req.params.id || '';
    if (!isValidDocId(postId)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }
    const store = readCmsStore();
    store.posts = store.posts.filter((p) => p.id !== postId);
    store.hasContent = true;
    store.updatedAt = new Date().toISOString();
    writeCmsStore(store);
    return res.status(200).json({ ok: true });
  });

  app.post('/api/admin/gallery', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const body = (req.body || {}) as Partial<GalleryItem> & { existingId?: string };
    const imageUrl = sanitizeSafeUrl(body.imageUrl, 2000);
    const thumbnailUrl = sanitizeSafeUrl(body.thumbnailUrl, 2000) || imageUrl;
    const caption = typeof body.caption === 'string' ? body.caption.trim().slice(0, 300) : '';
    if (!imageUrl || caption.length < 1) {
      return res.status(400).json({ error: 'Valid image URL and caption are required.' });
    }
    const category: GalleryCategory =
      typeof body.category === 'string' && ALLOWED_GALLERY_CATEGORIES.has(body.category)
        ? (body.category as GalleryCategory)
        : 'Community Outreach';

    const store = readCmsStore();
    const nowIso = new Date().toISOString();
    if (!store.hasContent && store.gallery.length === 0) {
      store.gallery = SEED_GALLERY_ITEMS.map((g) => ({ ...g, isSeeded: false }));
    }

    const requestedId =
      typeof body.existingId === 'string' && isValidDocId(body.existingId)
        ? body.existingId
        : `gal-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    const existingIdx = store.gallery.findIndex((g) => g.id === requestedId);
    const sortOrderNum = Number(body.sortOrder);
    const savedItem: GalleryItem = {
      id: requestedId,
      imageUrl,
      thumbnailUrl,
      caption,
      category,
      location: typeof body.location === 'string' ? body.location.trim().slice(0, 160) : '',
      eventDate: typeof body.eventDate === 'string' ? body.eventDate.trim().slice(0, 40) : '',
      featured: Boolean(body.featured),
      sortOrder:
        Number.isFinite(sortOrderNum) && sortOrderNum >= 0
          ? Math.min(100000, Math.round(sortOrderNum))
          : store.gallery.length + 1,
      published: body.published !== false,
      createdAt: existingIdx >= 0 ? store.gallery[existingIdx].createdAt || nowIso : nowIso,
      updatedAt: nowIso,
    };

    if (existingIdx >= 0) {
      store.gallery[existingIdx] = savedItem;
    } else {
      store.gallery.push(savedItem);
    }
    store.gallery.sort((a, b) => a.sortOrder - b.sortOrder);
    store.hasContent = true;
    store.updatedAt = nowIso;
    writeCmsStore(store);
    return res.status(existingIdx >= 0 ? 200 : 201).json(savedItem);
  });

  app.post('/api/admin/gallery/:id/reorder', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const itemId = req.params.id || '';
    const { direction } = (req.body || {}) as { direction?: string };
    if (!isValidDocId(itemId) || (direction !== 'up' && direction !== 'down')) {
      return res.status(400).json({ error: 'Invalid reorder request.' });
    }
    const store = readCmsStore();
    store.gallery.sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = store.gallery.findIndex((g) => g.id === itemId);
    if (idx < 0) return res.status(404).json({ error: 'Gallery item not found.' });
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= store.gallery.length) {
      return res.status(200).json({ gallery: store.gallery });
    }

    const tmpOrder = store.gallery[idx].sortOrder;
    store.gallery[idx].sortOrder = store.gallery[swapIdx].sortOrder;
    store.gallery[swapIdx].sortOrder =
      tmpOrder === store.gallery[idx].sortOrder
        ? tmpOrder + (direction === 'up' ? 1 : -1)
        : tmpOrder;
    store.gallery.sort((a, b) => a.sortOrder - b.sortOrder);
    store.updatedAt = new Date().toISOString();
    writeCmsStore(store);
    return res.status(200).json({ gallery: store.gallery });
  });

  app.delete('/api/admin/gallery/:id', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const itemId = req.params.id || '';
    if (!isValidDocId(itemId)) {
      return res.status(400).json({ error: 'Invalid gallery item ID.' });
    }
    const store = readCmsStore();
    store.gallery = store.gallery.filter((g) => g.id !== itemId);
    store.hasContent = true;
    store.updatedAt = new Date().toISOString();
    writeCmsStore(store);
    return res.status(200).json({ ok: true });
  });

  app.patch('/api/admin/messages/:id', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const msgId = req.params.id || '';
    if (!isValidDocId(msgId)) {
      return res.status(400).json({ error: 'Invalid message ID.' });
    }
    const { isRead } = (req.body || {}) as { isRead?: unknown };
    const store = readCmsStore();
    const target = store.messages.find((m) => m.id === msgId);
    if (target) {
      target.isRead = Boolean(isRead);
      writeCmsStore(store);
    }
    return res.status(200).json({ ok: true });
  });

  app.delete('/api/admin/messages/:id', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
    }
    const msgId = req.params.id || '';
    if (!isValidDocId(msgId)) {
      return res.status(400).json({ error: 'Invalid message ID.' });
    }
    const store = readCmsStore();
    store.messages = store.messages.filter((m) => m.id !== msgId);
    writeCmsStore(store);
    return res.status(200).json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Static Uploads & Authenticated Image Upload Endpoint
  // ---------------------------------------------------------------------------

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

  app.post('/api/uploads', async (req, res) => {
    const admin = await verifyAdminRequest(req.headers.authorization);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized: admin sign-in required.' });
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

  // ---------------------------------------------------------------------------
  // Contact Form Validation, Persistence, Rate Limiting & Email Notifications
  // ---------------------------------------------------------------------------

  app.post('/api/contact/notify', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (checkRateLimit(contactRateMap, clientIp, CONTACT_RATE_MAX)) {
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

    if (typeof websiteHoneypot === 'string' && websiteHoneypot.trim().length > 0) {
      return res.status(200).json({ ok: true, notified: false });
    }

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
    if (!ALLOWED_SUBJECTS.has(cleanSubject as ContactMessage['subject'])) {
      return res.status(400).json({ error: 'Please choose a valid subject.' });
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 4000) {
      return res
        .status(400)
        .json({ error: 'Please enter a message between 10 and 4000 characters.' });
    }

    // Store in server CMS store so admin sees messages under both auth modes
    try {
      const store = readCmsStore();
      store.messages.unshift({
        id: `msg-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        subject: cleanSubject as ContactMessage['subject'],
        message: cleanMessage,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      writeCmsStore(store);
    } catch (err) {
      console.error('Failed to store contact message on server:', err);
    }

    let emailSent = false;
    const resendKey = process.env.RESEND_API_KEY;
    const recipient = process.env.CONTACT_RECIPIENT_EMAIL || 'info@silverhealthawareness.com';
    const fromAddress =
      process.env.EMAIL_FROM ||
      'Silver Health Awareness Initiative <no-reply@silverhealthawareness.com>';

    if (resendKey) {
      try {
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
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(
      /\/$/,
      ''
    );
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
        (p) =>
          `  <url>\n    <loc>${baseUrl}${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${p === '/' || p === '/blog' ? 'weekly' : 'monthly'}</changefreq>\n  </url>`
      )
      .join('\n');

    res.type('application/xml');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
    );
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Vite 8 still calls transport.connect() in /@vite/client even when hmr/ws are false;
    // suppress that WebSocket attempt while preserving CSS updateStyle & createHotContext exports.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) return next();
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in middleware mode */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(patched);
      } catch (err) {
        return next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Silver Health Awareness Initiative server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
