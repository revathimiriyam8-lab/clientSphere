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
  }

  let rows: Array<Record<string, unknown>> = [];
  try {
    if (format === 'csv') {
      rows = parseCsv(rawContent);
    } else {
      const parsed = JSON.parse(rawContent);
      rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
    }
  } catch {
    res.status(400).json({
      error: `Could not parse ${format.toUpperCase()} content. Check formatting and try again.`,
    });
    return;
  }

  if (rows.length === 0) {
    res.status(400).json({ error: 'No valid records found in the uploaded file.' });
    return;
  }

  const now = new Date().toISOString();
  let importedCount = 0;

  if (entity === 'leads') {
    const newLeads: Lead[] = [];
    for (const row of rows.slice(0, 500)) {
      const name = String(row.name ?? row.Name ?? '').trim();
      const email = String(row.email ?? row.Email ?? '').trim();
      const company = String(row.company ?? row.Company ?? '').trim();
      if (!name || !email || !email.includes('@')) continue;

      const sourceRaw = String(row.source ?? row.Source ?? 'Website').trim() as LeadSource;
      const statusRaw = String(row.status ?? row.Status ?? 'New').trim() as LeadStatus;
      const priorityRaw = String(row.priority ?? row.Priority ?? 'Medium').trim() as PriorityLevel;
      const estimatedValue = Number(row.estimatedValue ?? row.value ?? row['Estimated Value'] ?? 0);

      newLeads.push({
        id: generateId('led'),
        name: name.slice(0, 120),
        email: email.slice(0, 160),
        phone: String(row.phone ?? row.Phone ?? '').trim().slice(0, 40),
        company: (company || 'Independent').slice(0, 120),
        source: VALID_SOURCES.includes(sourceRaw) ? sourceRaw : 'Website',
        status: VALID_LEAD_STATUSES.includes(statusRaw) ? statusRaw : 'New',
        priority: VALID_PRIORITIES.includes(priorityRaw) ? priorityRaw : 'Medium',
        estimatedValue: Number.isFinite(estimatedValue) && estimatedValue >= 0 ? estimatedValue : 0,
        notes: String(row.notes ?? row.Notes ?? '').trim().slice(0, 2000),
        ownerId: req.user!.id,
        createdAt: now,
        updatedAt: now,
      });
    }
    if (newLeads.length === 0) {
      res.status(400).json({ error: 'No valid leads found (name and valid email are required).' });
      return;
    }
    await mutateCollection<Lead[]>('leads', SEED_LEADS, (current) => [...newLeads, ...current]);
    importedCount = newLeads.length;
  } else if (entity === 'contacts') {
    const newContacts: Contact[] = [];
    for (const row of rows.slice(0, 500)) {
      const name = String(row.name ?? row.Name ?? '').trim();
      const email = String(row.email ?? row.Email ?? '').trim();
      if (!name || !email || !email.includes('@')) continue;
      const tagsRaw = row.tags ?? row.Tags ?? '';
      const tags = Array.isArray(tagsRaw)
        ? tagsRaw.map((t) => String(t).trim()).filter(Boolean)
        : String(tagsRaw)
            .split(/[;,]/)
            .map((t) => t.trim())
            .filter(Boolean);
      newContacts.push({
        id: generateId('cnt'),
        name: name.slice(0, 120),
        email: email.slice(0, 160),
        phone: String(row.phone ?? row.Phone ?? '').trim().slice(0, 40),
        companyId: '',
        companyName: String(row.companyName ?? row.company ?? row.Company ?? '').trim().slice(0, 120),
        jobTitle: String(row.jobTitle ?? row.title ?? row['Job Title'] ?? '').trim().slice(0, 100),
        address: String(row.address ?? row.Address ?? '').trim().slice(0, 240),
        tags: tags.slice(0, 10),
        notes: String(row.notes ?? row.Notes ?? '').trim().slice(0, 2000),
        ownerId: req.user!.id,
        createdAt: now,
        updatedAt: now,
      });
    }
    if (newContacts.length === 0) {
      res.status(400).json({ error: 'No valid contacts found (name and valid email are required).' });
      return;
    }
    await mutateCollection<Contact[]>('contacts', SEED_CONTACTS, (current) => [
      ...newContacts,
      ...current,
    ]);
    importedCount = newContacts.length;
  } else if (entity === 'companies') {
    const newCompanies: Company[] = [];
    for (const row of rows.slice(0, 500)) {
      const name = String(row.name ?? row.Name ?? '').trim();
      if (!name) continue;
      const revenue = Number(row.annualRevenue ?? row.revenue ?? 0);
      const rawWebsite = String(row.website ?? row.Website ?? '').trim();
      const safeWebsite =
        rawWebsite && /^https?:\/\//i.test(rawWebsite)
          ? rawWebsite
          : rawWebsite && !rawWebsite.includes(':')
            ? `https://${rawWebsite}`
            : '';
      newCompanies.push({
        id: generateId('cmp'),
        name: name.slice(0, 120),
        industry: String(row.industry ?? row.Industry ?? 'General Business').trim().slice(0, 80),
        size: String(row.size ?? row.Size ?? '10–50').trim().slice(0, 40),
        location: String(row.location ?? row.Location ?? '').trim().slice(0, 120),
        website: safeWebsite,
        primaryContact: String(row.primaryContact ?? row['Primary Contact'] ?? '').trim().slice(0, 120),
        annualRevenue: Number.isFinite(revenue) && revenue >= 0 ? revenue : 0,
        notes: String(row.notes ?? row.Notes ?? '').trim().slice(0, 2000),
        ownerId: req.user!.id,
        createdAt: now,
        updatedAt: now,
      });
    }
    if (newCompanies.length === 0) {
      res.status(400).json({ error: 'No valid companies found (name is required).' });
      return;
    }
    await mutateCollection<Company[]>('companies', SEED_COMPANIES, (current) => [
      ...newCompanies,
      ...current,
    ]);
    importedCount = newCompanies.length;
  }

  res.status(201).json({ importedCount, entity });
});
