import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { UserPublic } from '../src/types/crm.ts';
import { DEMO_USER_ID } from './seedData.ts';
import { mutateCollection, readCollection } from './storage.ts';

export interface StoredUser extends UserPublic {
  passwordHash: string;
  passwordSalt: string;
}

export interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export const SESSION_COOKIE_NAME = 'cs_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface AuthenticatedRequest extends Request {
  user?: UserPublic;
  sessionToken?: string;
  authViaCookie?: boolean;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function toPublicUser(user: StoredUser): UserPublic {
  const { passwordHash: _ph, passwordSalt: _ps, ...pub } = user;
  return pub;
}

export async function ensureDemoUser(): Promise<void> {
  const users = await readCollection<StoredUser[]>('users', []);
  if (users.length > 0) {
    return;
  }
  const initialPassword = process.env.DEMO_USER_PASSWORD || 'ClientSphere2026!';
  const { hash, salt } = hashPassword(initialPassword);
  const demoUser: StoredUser = {
    id: DEMO_USER_ID,
    name: 'Elena Vance',
    email: 'demo@clientsphere.io',
    role: 'Workspace Admin',
    title: 'VP of Revenue Operations',
    phone: '+1 (415) 555-0102',
    avatarUrl: '/src/assets/images/avatar_elena_vance_1797833735886.jpg',
    createdAt: new Date().toISOString(),
    passwordHash: hash,
    passwordSalt: salt,
  };
  await mutateCollection<StoredUser[]>('users', [], (current) =>
    current.length === 0 ? [demoUser] : current,
  );
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);

  await mutateCollection<StoredSession[]>('sessions', [], (sessions) => {
    const valid = sessions.filter((s) => new Date(s.expiresAt).getTime() > now.getTime());
    valid.push({
      tokenHash,
      userId,
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    });
    return valid.slice(-200);
  });

  return token;
}

export async function revokeSession(token: string | undefined): Promise<void> {
  if (!token) return;
  const tokenHash = hashSessionToken(token);
  await mutateCollection<StoredSession[]>('sessions', [], (sessions) =>
    sessions.filter((s) => s.tokenHash !== tokenHash),
  );
}

function isSecureRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  return req.secure;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isSecureRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const secure = isSecureRequest(req);
  const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractToken(req: Request): { token?: string; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookies = (req as Request & { cookies?: Record<string, string> }).cookies;
  const cookieToken = cookies?.[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, viaCookie: true };
  }
  return { token: undefined, viaCookie: false };
}

function passesCsrfCheck(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with'] === 'ClientSphere') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host.split(',')[0].trim();
    } catch {
      return false;
    }
  }
  return false;
}

export async function resolveUserFromRequest(req: AuthenticatedRequest): Promise<void> {
  const { token, viaCookie } = extractToken(req);
  if (!token) return;

  const tokenHash = hashSessionToken(token);
  const sessions = await readCollection<StoredSession[]>('sessions', []);
  const now = Date.now();
  const match = sessions.find(
    (s) => s.tokenHash === tokenHash && new Date(s.expiresAt).getTime() > now,
  );
  if (!match) return;

  const users = await readCollection<StoredUser[]>('users', []);
  const user = users.find((u) => u.id === match.userId);
  if (!user) return;

  req.user = toPublicUser(user);
  req.sessionToken = token;
  req.authViaCookie = viaCookie;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await resolveUserFromRequest(req);
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (req.authViaCookie && !passesCsrfCheck(req)) {
      res.status(403).json({ error: 'Request verification failed. Please reload and try again.' });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}
