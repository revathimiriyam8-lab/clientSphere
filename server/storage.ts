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
    const raw = await fs.promises.readFile(filePath, 'utf8');
    if (!raw.trim()) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Failed reading collection ${name}:`, err);
    return fallback;
  }
}

/**
 * Serialized atomic JSON file write using temp-file + rename so concurrent
 * requests never corrupt or partially truncate stored CRM data.
 */
export async function writeCollection<T>(name: CollectionName, data: T): Promise<void> {
  const filePath = resolveCollectionPath(name);
  const previous = writeLocks.get(name) ?? Promise.resolve();

  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
      const serialized = JSON.stringify(data, null, 2);
      await fs.promises.writeFile(tempPath, serialized, 'utf8');
      await fs.promises.rename(tempPath, filePath);
    });

  writeLocks.set(name, next);
  await next;
}

export async function mutateCollection<T>(
  name: CollectionName,
  fallback: T,
  updater: (current: T) => T | Promise<T>,
): Promise<T> {
  const previous = writeLocks.get(`mut:${name}`) ?? Promise.resolve();
  let result!: T;
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const current = await readCollection<T>(name, fallback);
      const updated = await updater(current);
      await writeCollection<T>(name, updated);
      result = updated;
    });
  writeLocks.set(`mut:${name}`, next);
  await next;
  return result;
}
