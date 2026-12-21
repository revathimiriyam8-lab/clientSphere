import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDemoUser } from './server/auth.ts';
import { authRouter } from './server/routes/authRoutes.ts';
import { crmRouter, seedAllCollections } from './server/routes/crmRoutes.ts';
import { dataRouter } from './server/routes/dataRoutes.ts';

dotenv.config();

const IS_PROD = process.env.NODE_ENV === 'production';

function resolvePort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0) return cliPort;
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (IS_PROD && Number.isInteger(envPort) && envPort > 0) {
    return envPort;
  }
  if (Number.isInteger(envPort) && envPort > 0 && envPort !== nginxPort) {
    return envPort;
  }
  return Number(process.env.DEFAULT_APP_PORT) || 3000;
}

const PORT = resolvePort();

async function startServer(): Promise<void> {
  await ensureDemoUser();
  await seedAllCollections();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(express.json({ limit: '3mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ClientSphere CRM' });
