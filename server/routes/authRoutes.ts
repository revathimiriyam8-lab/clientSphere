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
    return;
  }
  const { name, email, password, title, phone } = parsed.data;
  const users = await readCollection<StoredUser[]>('users', []);
  if (users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const newUser: StoredUser = {
    id: generateId('usr'),
    name,
    email,
    role: 'Member',
    title: title || 'Account Executive',
    phone: phone || '',
    createdAt: new Date().toISOString(),
    passwordHash: hash,
    passwordSalt: salt,
  };

  await mutateCollection<StoredUser[]>('users', [], (current) => [...current, newUser]);
  const token = await createSession(newUser.id);
  setSessionCookie(req, res, token);
  res.status(201).json({ user: toPublicUser(newUser), token });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid credentials' });
    return;
  }
  const { email, password } = parsed.data;
  const users = await readCollection<StoredUser[]>('users', []);
  const user = users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = await createSession(user.id);
  setSessionCookie(req, res, token);
  res.json({ user: toPublicUser(user), token });
});

authRouter.post('/demo', async (req, res) => {
  const users = await readCollection<StoredUser[]>('users', []);
  const demoUser = users.find((u) => u.id === DEMO_USER_ID) ?? users[0];
  if (!demoUser) {
    res.status(404).json({ error: 'Demo workspace account is unavailable.' });
    return;
  }
  const token = await createSession(demoUser.id);
  setSessionCookie(req, res, token);
  res.json({ user: toPublicUser(demoUser), token });
});

authRouter.post('/logout', async (req: AuthenticatedRequest, res) => {
  await resolveUserFromRequest(req);
  await revokeSession(req.sessionToken);
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

authRouter.put('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile data' });
    return;
  }
  const userId = req.user!.id;
  let updatedPublic = req.user!;
  await mutateCollection<StoredUser[]>('users', [], (users) =>
    users.map((u) => {
      if (u.id !== userId) return u;
      const next = {
        ...u,
        name: parsed.data.name,
        title: parsed.data.title,
        phone: parsed.data.phone,
      };
      updatedPublic = toPublicUser(next);
      return next;
    }),
  );
  res.json({ user: updatedPublic });
});

authRouter.put('/password', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid password input' });
    return;
  }
  const userId = req.user!.id;
  const users = await readCollection<StoredUser[]>('users', []);
  const existing = users.find((u) => u.id === userId);
  if (!existing) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  if (!verifyPassword(parsed.data.currentPassword, existing.passwordHash, existing.passwordSalt)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.newPassword);
  await mutateCollection<StoredUser[]>('users', [], (list) =>
    list.map((u) => (u.id === userId ? { ...u, passwordHash: hash, passwordSalt: salt } : u)),
  );
  res.json({ ok: true });
});
