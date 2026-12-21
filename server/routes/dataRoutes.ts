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
