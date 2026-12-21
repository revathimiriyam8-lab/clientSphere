import express from 'express';
import type {
  Activity,
  Company,
  Contact,
  Deal,
  Lead,
  LeadSource,
  LeadStatus,
  PriorityLevel,
  TaskItem,
} from '../../src/types/crm.ts';
import { requireAuth, type AuthenticatedRequest } from '../auth.ts';
import { parseCsv, toCsv } from '../csv.ts';
import {
  SEED_ACTIVITIES,
  SEED_COMPANIES,
  SEED_CONTACTS,
  SEED_DEALS,
  SEED_LEADS,
  SEED_TASKS,
} from '../seedData.ts';
import { generateId, mutateCollection, readCollection } from '../storage.ts';

export const dataRouter = express.Router();
dataRouter.use(requireAuth);

const EXPORTABLE_ENTITIES = [
  'leads',
  'contacts',
  'companies',
  'deals',
  'activities',
  'tasks',
  'full-backup',
] as const;

type ExportEntity = (typeof EXPORTABLE_ENTITIES)[number];

function isValidEntity(value: string): value is ExportEntity {
  return (EXPORTABLE_ENTITIES as readonly string[]).includes(value);
}

dataRouter.get('/export/:entity', async (req, res) => {
  const { entity } = req.params;
  const format = req.query.format === 'csv' ? 'csv' : 'json';

  if (!isValidEntity(entity)) {
    res.status(400).json({ error: 'Unsupported export entity.' });
    return;
  }

  const stamp = new Date().toISOString().slice(0, 10);

  if (entity === 'full-backup') {
    const [leads, contacts, companies, deals, activities, tasks] = await Promise.all([
      readCollection<Lead[]>('leads', SEED_LEADS),
      readCollection<Contact[]>('contacts', SEED_CONTACTS),
      readCollection<Company[]>('companies', SEED_COMPANIES),
      readCollection<Deal[]>('deals', SEED_DEALS),
      readCollection<Activity[]>('activities', SEED_ACTIVITIES),
      readCollection<TaskItem[]>('tasks', SEED_TASKS),
    ]);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="clientsphere-backup-${stamp}.json"`);
    res.send(
      JSON.stringify(
        { exportedAt: new Date().toISOString(), leads, contacts, companies, deals, activities, tasks },
        null,
        2,
      ),
    );
    return;
  }

  const dataMap: Record<
    Exclude<ExportEntity, 'full-backup'>,
    () => Promise<Array<Record<string, unknown>>>
  > = {
    leads: async () =>
      (await readCollection<Lead[]>('leads', SEED_LEADS)) as unknown as Array<Record<string, unknown>>,
    contacts: async () =>
      (await readCollection<Contact[]>('contacts', SEED_CONTACTS)) as unknown as Array<Record<string, unknown>>,
    companies: async () =>
      (await readCollection<Company[]>('companies', SEED_COMPANIES)) as unknown as Array<Record<string, unknown>>,
    deals: async () =>
      (await readCollection<Deal[]>('deals', SEED_DEALS)) as unknown as Array<Record<string, unknown>>,
    activities: async () =>
      (await readCollection<Activity[]>('activities', SEED_ACTIVITIES)) as unknown as Array<Record<string, unknown>>,
    tasks: async () =>
      (await readCollection<TaskItem[]>('tasks', SEED_TASKS)) as unknown as Array<Record<string, unknown>>,
  };

  const rows = await dataMap[entity]();
  if (format === 'csv') {
    const csv = toCsv(rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="clientsphere-${entity}-${stamp}.csv"`);
    res.send(csv);
    return;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="clientsphere-${entity}-${stamp}.json"`);
  res.send(JSON.stringify(rows, null, 2));
});

const VALID_SOURCES: LeadSource[] = [
  'Website',
  'Referral',
  'Cold Outreach',
  'LinkedIn',
  'Conference',
  'Partner',
];
const VALID_LEAD_STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Converted',
  'Lost',
];
const VALID_PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High'];

dataRouter.post('/import/:entity', async (req: AuthenticatedRequest, res) => {
  const { entity } = req.params;
  if (entity !== 'leads' && entity !== 'contacts' && entity !== 'companies') {
    res.status(400).json({ error: 'Imports support leads, contacts, or companies.' });
    return;
  }
  const format = req.body?.format === 'csv' ? 'csv' : 'json';
  const rawContent = typeof req.body?.content === 'string' ? req.body.content : '';
  if (!rawContent.trim()) {
    res.status(400).json({ error: 'Please provide file content to import.' });
    return;
  }
  if (rawContent.length > 2_000_000) {
    res.status(400).json({ error: 'Import file exceeds the 2 MB safety limit.' });
    return;
