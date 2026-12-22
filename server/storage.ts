import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.cwd(), 'data');

export const ALLOWED_COLLECTIONS = [
  'users',
  'sessions',
  'leads',
  'contacts',
  'companies',
  'deals',
  'activities',
  'tasks',
  'settings',
] as const;

export type CollectionName = (typeof ALLOWED_COLLECTIONS)[number];

const writeLocks = new Map<string, Promise<unknown>>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function resolveCollectionPath(name: CollectionName): string {
  ensureDataDir();
  if (!ALLOWED_COLLECTIONS.includes(name)) {
    throw new Error(`Invalid collection name: ${String(name)}`);
  }
  const filePath = path.resolve(DATA_DIR, `${name}.json`);
  if (!filePath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Resolved path escapes data directory');
  }
  return filePath;
}

export function generateId(prefix: string): string {
  const short = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  return `${prefix}_${short}`;
}

export async function readCollection<T>(name: CollectionName, fallback: T): Promise<T> {
  const filePath = resolveCollectionPath(name);
  try {
    if (!fs.existsSync(filePath)) {
      await writeCollection(name, fallback);
      return fallback;
    }
