import express from 'express';
import { z } from 'zod';
import {
  clearSessionCookie,
  createSession,
  hashPassword,
  requireAuth,
  resolveUserFromRequest,
  revokeSession,
  setSessionCookie,
  toPublicUser,
  verifyPassword,
  type AuthenticatedRequest,
  type StoredUser,
} from '../auth.ts';
import { DEMO_USER_ID } from '../seedData.ts';
import { generateId, mutateCollection, readCollection } from '../storage.ts';

export const authRouter = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  title: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(40).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  title: z.string().trim().max(80).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

authRouter.get('/me', async (req: AuthenticatedRequest, res) => {
  await resolveUserFromRequest(req);
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  res.json({ user: req.user, token: req.sessionToken });
});

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid registration data' });
