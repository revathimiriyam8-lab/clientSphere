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
