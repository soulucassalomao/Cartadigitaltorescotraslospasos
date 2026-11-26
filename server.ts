import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import * as webpush from 'web-push';
import { DEFAULT_MENU_DATA } from './src/data/defaultMenuData.ts';
import type { LiveAlert, MenuCategory, MenuDatabase, MenuItem, Promo, StoreInfo } from './src/types/menu.ts';

dotenv.config();

const PORT = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? '/tmp/toresco-data' : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'toresco-store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface PushSubRecord {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

interface PersistedData {
  menu: MenuDatabase;
  ownerAuth: {
    salt: string;
    hash: string;
  } | null;
  vapidKeys: {
    publicKey: string;
    privateKey: string;
  };
  pushSubscriptions: PushSubRecord[];
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function cloneDefaultMenu(): MenuDatabase {
  return JSON.parse(JSON.stringify(DEFAULT_MENU_DATA)) as MenuDatabase;
}

function loadStore(): PersistedData {
  ensureDataDir();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      if (parsed && parsed.menu && parsed.vapidKeys) {
        return {
          menu: parsed.menu,
          ownerAuth: parsed.ownerAuth || null,
          vapidKeys: parsed.vapidKeys,
          pushSubscriptions: Array.isArray(parsed.pushSubscriptions) ? parsed.pushSubscriptions : [],
        };
      }
    } catch (err) {
      console.error('Failed to parse store file, initializing defaults:', err);
    }
  }

  const generatedKeys = webpush.generateVAPIDKeys();
  const initial: PersistedData = {
    menu: cloneDefaultMenu(),
    ownerAuth: null,
    vapidKeys: {
      publicKey: process.env.VAPID_PUBLIC_KEY || generatedKeys.publicKey,
      privateKey: process.env.VAPID_PRIVATE_KEY || generatedKeys.privateKey,
    },
    pushSubscriptions: [],
  };
  fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

let store: PersistedData = loadStore();

function saveStore() {
  ensureDataDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

const activeVapidPublic = process.env.VAPID_PUBLIC_KEY || store.vapidKeys.publicKey;
const activeVapidPrivate = process.env.VAPID_PRIVATE_KEY || store.vapidKeys.privateKey;
webpush.setVapidDetails('mailto:hola@torescocafe.com', activeVapidPublic, activeVapidPrivate);

// Security helpers
function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(envPasscode, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'owner',
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { role?: string; exp?: number };
    return parsed.role === 'owner' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  next();
}

function sanitizeImageSrc(url: unknown, fallback = ''): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return fallback;
}

function sanitizeExternalUrl(url: unknown, fallback = ''): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return fallback;
}

// SSE Live Client Management
interface SseClient {
  id: string;
  res: Response;
}
const sseClients = new Map<string, SseClient>();

function broadcastSse(event: string, data: unknown) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const [id, client] of sseClients.entries()) {
    try {
      client.res.write(payload);
    } catch {
      sseClients.delete(id);
    }
  }
}

function broadcastStats() {
  broadcastSse('stats', {
    connectedClients: sseClients.size,
    pushSubscribers: store.pushSubscriptions.length,
  });
}

const app = express();

function registerApi() {
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  // Public Menu API
  app.get('/api/menu', (_req, res) => {
    res.json(store.menu);
  });

  app.get('/api/stats', (_req, res) => {
    res.json({
      connectedClients: sseClients.size,
      pushSubscribers: store.pushSubscriptions.length,
    });
  });

  // SSE Realtime Stream
  app.get('/api/events', (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });

    const clientId = crypto.randomUUID();
    sseClients.set(clientId, { id: clientId, res });

    res.write(`event: connected\ndata: ${JSON.stringify({ clientId, updatedAt: store.menu.updatedAt })}\n\n`);
    broadcastStats();

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(clientId);
      broadcastStats();
    });
  });

  // Web Push Subscriptions
  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({ publicKey: activeVapidPublic });
  });

  app.post('/api/push/subscribe', (req, res) => {
    const sub = req.body as Partial<PushSubRecord>;
    if (!sub || typeof sub.endpoint !== 'string' || !sub.keys?.p256dh || !sub.keys?.auth) {
      res.status(400).json({ error: 'Invalid push subscription' });
      return;
    }
    const existingIdx = store.pushSubscriptions.findIndex((s) => s.endpoint === sub.endpoint);
    const cleanSub: PushSubRecord = {
      endpoint: sub.endpoint,
      expirationTime: sub.expirationTime ?? null,
      keys: {
        p256dh: String(sub.keys.p256dh),
        auth: String(sub.keys.auth),
      },
    };
    if (existingIdx >= 0) {
      store.pushSubscriptions[existingIdx] = cleanSub;
    } else {
      store.pushSubscriptions.push(cleanSub);
    }
    saveStore();
    broadcastStats();
    res.json({ ok: true, pushSubscribers: store.pushSubscriptions.length });
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint : '';
    if (endpoint) {
      store.pushSubscriptions = store.pushSubscriptions.filter((s) => s.endpoint !== endpoint);
      saveStore();
      broadcastStats();
    }
    res.json({ ok: true });
  });

  // Owner Auth Endpoints
  app.get('/api/owner/auth-status', (_req, res) => {
    const envPasscode = (process.env.OWNER_PASSCODE || '').trim();
    res.json({
      isConfigured: Boolean(envPasscode || store.ownerAuth),
      envOverride: Boolean(envPasscode),
    });
  });

  app.post('/api/owner/setup', (req, res) => {
    const envPasscode = (process.env.OWNER_PASSCODE || '').trim();
    if (envPasscode || store.ownerAuth) {
      res.status(403).json({ error: 'Owner password is already configured' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 4 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 4 and 128 characters' });
      return;
    }
    store.ownerAuth = hashPassword(password);
    saveStore();
    res.json({ token: signToken() });
  });

  app.post('/api/owner/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const envPasscode = (process.env.OWNER_PASSCODE || '').trim();

    let valid = false;
    if (envPasscode) {
      valid = verifyEnvPasscode(password, envPasscode);
    } else if (store.ownerAuth) {
      valid = verifyPassword(password, store.ownerAuth.salt, store.ownerAuth.hash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }
    res.json({ token: signToken() });
  });

  app.get('/api/owner/verify', requireOwnerAuth, (_req, res) => {
    res.json({ valid: true });
  });

  app.post('/api/owner/change-password', requireOwnerAuth, (req, res) => {
    const envPasscode = (process.env.OWNER_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(400).json({ error: 'Password is managed by environment variable OWNER_PASSCODE' });
      return;
    }
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 4 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password must be between 4 and 128 characters' });
      return;
    }
    store.ownerAuth = hashPassword(newPassword);
    saveStore();
    res.json({ ok: true });
  });

  // Owner Protected Menu Mutations
  app.put('/api/owner/items', requireOwnerAuth, (req, res) => {
    const items = req.body?.items;
    if (!Array.isArray(items)) {
      res.status(400).json({ error: 'Invalid items payload' });
      return;
    }
    store.menu.items = (items as MenuItem[]).map((item, idx) => ({
      ...item,
      image: sanitizeImageSrc(item.image, '/src/assets/images/toresco_specialty_coffee_1795704556188.jpg'),
      price: Math.max(0, Math.round(Number(item.price) || 0)),
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx + 1,
    }));
    store.menu.updatedAt = new Date().toISOString();
    saveStore();
    broadcastSse('menu:updated', store.menu);
    res.json(store.menu);
  });

  app.put('/api/owner/categories', requireOwnerAuth, (req, res) => {
    const categories = req.body?.categories;
    if (!Array.isArray(categories)) {
      res.status(400).json({ error: 'Invalid categories payload' });
      return;
    }
    store.menu.categories = (categories as MenuCategory[]).map((cat, idx) => ({
      ...cat,
      sortOrder: idx + 1,
    }));
    store.menu.updatedAt = new Date().toISOString();
    saveStore();
    broadcastSse('menu:updated', store.menu);
    res.json(store.menu);
  });

  app.put('/api/owner/promos', requireOwnerAuth, (req, res) => {
    const promos = req.body?.promos;
    if (!Array.isArray(promos)) {
      res.status(400).json({ error: 'Invalid promos payload' });
      return;
    }
    store.menu.promos = promos as Promo[];
    store.menu.updatedAt = new Date().toISOString();
    saveStore();
    broadcastSse('menu:updated', store.menu);
    res.json(store.menu);
  });

  app.put('/api/owner/store-info', requireOwnerAuth, (req, res) => {
    const info = req.body?.storeInfo as StoreInfo | undefined;
    if (!info || typeof info.name !== 'string') {
      res.status(400).json({ error: 'Invalid store info' });
      return;
    }
    store.menu.storeInfo = {
      ...info,
      logoUrl: sanitizeImageSrc(info.logoUrl, '/icon.svg'),
      deliveryUrl: sanitizeExternalUrl(info.deliveryUrl, store.menu.storeInfo.deliveryUrl),
      mapsUrl: sanitizeExternalUrl(info.mapsUrl, store.menu.storeInfo.mapsUrl),
      googleReviewsUrl: sanitizeExternalUrl(info.googleReviewsUrl, store.menu.storeInfo.googleReviewsUrl),
    };
    store.menu.updatedAt = new Date().toISOString();
    saveStore();
    broadcastSse('menu:updated', store.menu);
    res.json(store.menu);
  });

  app.post('/api/owner/import', requireOwnerAuth, (req, res) => {
    const imported = req.body?.menu as Partial<MenuDatabase> | undefined;
    if (!imported || !imported.storeInfo || !Array.isArray(imported.categories) || !Array.isArray(imported.items)) {
      res.status(400).json({ error: 'Invalid backup structure' });
      return;
    }
    store.menu = {
      storeInfo: {
        ...imported.storeInfo,
        logoUrl: sanitizeImageSrc(imported.storeInfo.logoUrl, '/icon.svg'),
      },
      categories: imported.categories,
      items: imported.items.map((item) => ({
        ...item,
        image: sanitizeImageSrc(item.image, '/src/assets/images/toresco_specialty_coffee_1795704556188.jpg'),
      })),
      promos: Array.isArray(imported.promos) ? imported.promos : [],
      recentAlerts: Array.isArray(imported.recentAlerts) ? imported.recentAlerts : [],
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    broadcastSse('menu:updated', store.menu);
    res.json(store.menu);
  });

  app.post('/api/owner/restore-default', requireOwnerAuth, (_req, res) => {
    store.menu = cloneDefaultMenu();
    store.menu.updatedAt = new Date().toISOString();
    saveStore();
    broadcastSse('menu:updated', store.menu);
    res.json(store.menu);
  });

  app.post('/api/owner/notify', requireOwnerAuth, async (req, res) => {
    const body = req.body as Partial<LiveAlert>;
    if (!body || !body.title || !body.message) {
      res.status(400).json({ error: 'Title and message are required' });
      return;
    }

    const alert: LiveAlert = {
      id: `alert-${Date.now()}`,
      type: body.type || 'general',
      title: body.title,
      message: body.message,
      itemId: body.itemId,
      itemName: body.itemName,
      price: typeof body.price === 'number' ? body.price : undefined,
      imageUrl: sanitizeImageSrc(body.imageUrl, ''),
      createdAt: new Date().toISOString(),
    };

    store.menu.recentAlerts = [alert, ...(store.menu.recentAlerts || [])].slice(0, 15);
    store.menu.updatedAt = new Date().toISOString();
    saveStore();

    // 1. Live SSE push to all connected tabs
    broadcastSse('alert:new', alert);

    // 2. Real Web Push to subscribed devices
    const pushPayload = JSON.stringify({
      title: `TORESCO · ${alert.title.es || alert.title.pt || alert.title.en}`,
      body: alert.message.es || alert.message.pt || alert.message.en,
      url: alert.itemId ? `/?item=${encodeURIComponent(alert.itemId)}` : '/',
      itemId: alert.itemId || null,
      image: alert.imageUrl && alert.imageUrl.startsWith('/') ? alert.imageUrl : undefined,
      tag: `toresco-${alert.type}`,
    });

    const staleEndpoints: string[] = [];
    let pushDelivered = 0;

    await Promise.all(
      store.pushSubscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(sub, pushPayload);
          pushDelivered += 1;
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            staleEndpoints.push(sub.endpoint);
          }
        }
      })
    );

    if (staleEndpoints.length > 0) {
      store.pushSubscriptions = store.pushSubscriptions.filter((s) => !staleEndpoints.includes(s.endpoint));
      saveStore();
      broadcastStats();
    }

    res.json({
      alert,
      liveDelivered: sseClients.size,
      pushDelivered,
    });
  });

}

async function startServer() {
  registerApi();

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TORESCO server listening on http://localhost:${PORT}`);
  });
}

if (IS_VERCEL) {
  // On Vercel, static files are served by the CDN; this app only handles /api/*.
  registerApi();
} else {
  startServer().catch((err) => {
    console.error('Server failed to start:', err);
    process.exit(1);
  });
}

export default app;
