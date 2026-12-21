import express from 'express';
import { z } from 'zod';
import type {
  Activity,
  AppSettings,
  Company,
  Contact,
  DashboardSummary,
  Deal,
  DealStage,
  Lead,
  LeadStatus,
  ReportsAnalytics,
  TaskItem,
} from '../../src/types/crm.ts';
import { requireAuth, type AuthenticatedRequest } from '../auth.ts';
import {
  SEED_ACTIVITIES,
  SEED_COMPANIES,
  SEED_CONTACTS,
  SEED_DEALS,
  SEED_LEADS,
  SEED_SETTINGS,
  SEED_TASKS,
} from '../seedData.ts';
import { generateId, mutateCollection, readCollection, writeCollection } from '../storage.ts';

export const crmRouter = express.Router();
crmRouter.use(requireAuth);

const leadStatusEnum = z.enum(['New', 'Contacted', 'Qualified', 'Proposal', 'Converted', 'Lost']);
const priorityEnum = z.enum(['Low', 'Medium', 'High']);
const leadSourceEnum = z.enum([
  'Website',
  'Referral',
  'Cold Outreach',
  'LinkedIn',
  'Conference',
  'Partner',
]);
const dealStageEnum = z.enum([
  'Discovery',
  'Qualification',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
]);
const activityTypeEnum = z.enum(['Call', 'Meeting', 'Email', 'Note']);
const taskStatusEnum = z.enum(['Pending', 'In Progress', 'Completed']);

const safeUrlSchema = z
  .string()
  .trim()
  .max(200)
  .refine((val) => {
    if (!val) return true;
    try {
      const normalized = /^https?:\/\//i.test(val) ? val : `https://${val}`;
      const u = new URL(normalized);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Enter a valid http(s) website URL');

const leadInputSchema = z.object({
  name: z.string().trim().min(1, 'Lead name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().max(40).optional().default(''),
  company: z.string().trim().min(1, 'Company name is required').max(120),
  source: leadSourceEnum,
  status: leadStatusEnum,
  priority: priorityEnum,
  estimatedValue: z.coerce.number().min(0, 'Value cannot be negative').max(100000000),
  notes: z.string().trim().max(2000).optional().default(''),
});

const contactInputSchema = z.object({
  name: z.string().trim().min(1, 'Contact name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().max(40).optional().default(''),
  companyId: z.string().trim().optional().default(''),
  companyName: z.string().trim().max(120).optional().default(''),
  jobTitle: z.string().trim().max(100).optional().default(''),
  address: z.string().trim().max(240).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  notes: z.string().trim().max(2000).optional().default(''),
});

const companyInputSchema = z.object({
  name: z.string().trim().min(1, 'Company name is required').max(120),
  industry: z.string().trim().min(1, 'Industry is required').max(80),
  size: z.string().trim().max(40).optional().default('10–50'),
  location: z.string().trim().max(120).optional().default(''),
  website: safeUrlSchema.optional().default(''),
  primaryContact: z.string().trim().max(120).optional().default(''),
  annualRevenue: z.coerce.number().min(0).max(10000000000).optional().default(0),
  notes: z.string().trim().max(2000).optional().default(''),
});

const dealInputSchema = z.object({
  title: z.string().trim().min(1, 'Deal title is required').max(140),
  companyId: z.string().trim().optional().default(''),
  companyName: z.string().trim().max(120).optional().default(''),
  contactId: z.string().trim().optional().default(''),
  contactName: z.string().trim().max(120).optional().default(''),
  stage: dealStageEnum,
  value: z.coerce.number().min(0).max(100000000),
  probability: z.coerce.number().min(0).max(100),
  expectedCloseDate: z.string().trim().min(4, 'Expected close date is required'),
  owner: z.string().trim().max(80).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
});

const activityInputSchema = z.object({
  type: activityTypeEnum,
  subject: z.string().trim().min(1, 'Subject is required').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  relatedType: z.enum(['lead', 'contact', 'deal', 'company']),
  relatedId: z.string().trim().min(1, 'Select a related record'),
  relatedName: z.string().trim().max(140).optional().default(''),
  occurredAt: z.string().trim().optional(),
  followUpDate: z.string().trim().optional().default(''),
  completedFollowUp: z.boolean().optional().default(false),
  owner: z.string().trim().max(80).optional().default(''),
});

const taskInputSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  priority: priorityEnum,
  status: taskStatusEnum,
  dueDate: z.string().trim().min(4, 'Due date is required'),
  assignee: z.string().trim().min(1, 'Assignee is required').max(80),
  relatedType: z.enum(['lead', 'contact', 'deal', 'company', 'none']).optional().default('none'),
  relatedId: z.string().trim().optional().default(''),
  relatedName: z.string().trim().optional().default(''),
});

const settingsInputSchema = z.object({
  companyName: z.string().trim().min(1).max(120),
  companyDomain: z.string().trim().max(120).optional().default(''),
  companyAddress: z.string().trim().max(240).optional().default(''),
  currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR']),
  fiscalYearStart: z.string().trim().min(3).max(20),
  defaultLeadSource: leadSourceEnum,
  theme: z.enum(['ivory', 'forest-dark']),
  compactTables: z.boolean(),
  weeklyDigestEmail: z.boolean(),
  followUpReminderDays: z.coerce.number().int().min(1).max(30),
});

function monthLabelsLast(count: number): Array<{ key: string; label: string }> {
  const result: Array<{ key: string; label: string }> = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    result.push({ key, label });
  }
  return result;
}

function monthKeyFromIso(iso: string | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export async function seedAllCollections(): Promise<void> {
  await Promise.all([
    readCollection<Company[]>('companies', SEED_COMPANIES),
    readCollection<Contact[]>('contacts', SEED_CONTACTS),
    readCollection<Lead[]>('leads', SEED_LEADS),
    readCollection<Deal[]>('deals', SEED_DEALS),
    readCollection<Activity[]>('activities', SEED_ACTIVITIES),
    readCollection<TaskItem[]>('tasks', SEED_TASKS),
    readCollection<AppSettings>('settings', SEED_SETTINGS),
  ]);
}

// ---------- Dashboard Summary ----------
crmRouter.get('/dashboard/summary', async (_req, res) => {
  const [leads, contacts, deals, activities, tasks] = await Promise.all([
    readCollection<Lead[]>('leads', SEED_LEADS),
    readCollection<Contact[]>('contacts', SEED_CONTACTS),
    readCollection<Deal[]>('deals', SEED_DEALS),
    readCollection<Activity[]>('activities', SEED_ACTIVITIES),
    readCollection<TaskItem[]>('tasks', SEED_TASKS),
  ]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const activeDealsList = deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
  const wonDealsList = deals.filter((d) => d.stage === 'Won');
  const pendingTasksList = tasks.filter((t) => t.status !== 'Completed');
  const overdueTasksList = pendingTasksList.filter((t) => t.dueDate < todayStr);
  const convertedLeads = leads.filter((l) => l.status === 'Converted').length;

  const months = monthLabelsLast(6);
  const monthlySales = months.map((m) => {
    const won = wonDealsList
      .filter((d) => monthKeyFromIso(d.expectedCloseDate || d.updatedAt) === m.key)
      .reduce((acc, d) => acc + d.value, 0);
    const pipeline = deals
      .filter((d) => monthKeyFromIso(d.createdAt) === m.key && d.stage !== 'Lost')
      .reduce((acc, d) => acc + d.value, 0);
    const dealsClosed = wonDealsList.filter(
      (d) => monthKeyFromIso(d.expectedCloseDate || d.updatedAt) === m.key,
    ).length;
    return { month: m.label, won, pipeline, dealsClosed };
  });

  const stageOrder: DealStage[] = [
    'Discovery',
    'Qualification',
    'Proposal',
    'Negotiation',
    'Won',
    'Lost',
  ];
  const pipelineByStage = stageOrder.map((stage) => {
    const matching = deals.filter((d) => d.stage === stage);
    return {
      stage,
      count: matching.length,
      value: matching.reduce((sum, d) => sum + d.value, 0),
    };
  });

  const statusOrder: LeadStatus[] = [
    'New',
    'Contacted',
    'Qualified',
    'Proposal',
    'Converted',
    'Lost',
  ];
  const leadStatusBreakdown = statusOrder.map((status) => ({
    status,
    count: leads.filter((l) => l.status === status).length,
  }));

  const recentActivities = [...activities]
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, 6);

  const upcomingFollowUps = [...activities]
    .filter((a) => a.followUpDate && !a.completedFollowUp)
    .sort((a, b) => (a.followUpDate ?? '').localeCompare(b.followUpDate ?? ''))
    .slice(0, 5);

  const upcomingTasks = [...pendingTasksList]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const payload: DashboardSummary = {
    metrics: {
      totalCustomers: contacts.length,
      totalLeads: leads.length,
      activeDeals: activeDealsList.length,
      pendingTasks: pendingTasksList.length,
      overdueTasks: overdueTasksList.length,
      totalPipelineValue: activeDealsList.reduce((sum, d) => sum + d.value, 0),
      weightedPipelineValue: Math.round(
        activeDealsList.reduce((sum, d) => sum + d.value * (d.probability / 100), 0),
      ),
      wonRevenue: wonDealsList.reduce((sum, d) => sum + d.value, 0),
      conversionRate: leads.length > 0 ? Math.round((convertedLeads / leads.length) * 1000) / 10 : 0,
    },
    monthlySales,
    pipelineByStage,
    leadStatusBreakdown,
    recentActivities,
    upcomingFollowUps,
    upcomingTasks,
  };

  res.json(payload);
});

// ---------- Leads CRUD & Conversion ----------
crmRouter.get('/leads', async (_req, res) => {
  const leads = await readCollection<Lead[]>('leads', SEED_LEADS);
  res.json({ items: leads });
});

crmRouter.post('/leads', async (req: AuthenticatedRequest, res) => {
  const parsed = leadInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid lead fields' });
    return;
  }
  const now = new Date().toISOString();
  const lead: Lead = {
    id: generateId('led'),
    ...parsed.data,
    ownerId: req.user!.id,
    createdAt: now,
    updatedAt: now,
  };
  await mutateCollection<Lead[]>('leads', SEED_LEADS, (list) => [lead, ...list]);
  res.status(201).json({ item: lead });
});

crmRouter.put('/leads/:id', async (req, res) => {
  const parsed = leadInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid lead fields' });
    return;
  }
  const { id } = req.params;
  let updated: Lead | null = null;
  await mutateCollection<Lead[]>('leads', SEED_LEADS, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updated = { ...item, ...parsed.data, updatedAt: new Date().toISOString() };
      return updated;
    }),
  );
  if (!updated) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }
  res.json({ item: updated });
});

crmRouter.delete('/leads/:id', async (req, res) => {
  const { id } = req.params;
  let removed = false;
  await mutateCollection<Lead[]>('leads', SEED_LEADS, (list) => {
    const next = list.filter((item) => item.id !== id);
    removed = next.length < list.length;
    return next;
  });
  if (!removed) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }
  res.json({ ok: true });
});

crmRouter.post('/leads/:id/convert', async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const createDeal = Boolean(req.body?.createDeal);
  const dealTitle =
    typeof req.body?.dealTitle === 'string' && req.body.dealTitle.trim()
      ? req.body.dealTitle.trim().slice(0, 140)
      : undefined;

  const leads = await readCollection<Lead[]>('leads', SEED_LEADS);
  const lead = leads.find((l) => l.id === id);
  if (!lead) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }
  if (lead.status === 'Converted' && lead.convertedContactId) {
    res.status(409).json({ error: 'This lead has already been converted to a customer.' });
    return;
  }

  const now = new Date().toISOString();
  const companies = await readCollection<Company[]>('companies', SEED_COMPANIES);
  let company = companies.find(
    (c) => c.name.toLowerCase() === lead.company.trim().toLowerCase(),
  );
  if (!company) {
    company = {
      id: generateId('cmp'),
      name: lead.company.trim(),
      industry: 'General Business',
      size: '50–200',
      location: 'Unspecified',
      website: '',
      primaryContact: lead.name,
      annualRevenue: 0,
      notes: `Created from lead conversion on ${now.slice(0, 10)}. ${lead.notes}`.trim(),
      ownerId: req.user!.id,
      createdAt: now,
      updatedAt: now,
    };
    const newCompany = company;
    await mutateCollection<Company[]>('companies', SEED_COMPANIES, (list) => [newCompany, ...list]);
  }

  const contact: Contact = {
    id: generateId('cnt'),
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    companyId: company.id,
    companyName: company.name,
    jobTitle: 'Primary Contact',
    address: '',
    tags: ['Converted Lead', lead.source],
    notes: lead.notes,
    ownerId: req.user!.id,
    createdAt: now,
    updatedAt: now,
  };
  await mutateCollection<Contact[]>('contacts', SEED_CONTACTS, (list) => [contact, ...list]);

  let createdDeal: Deal | undefined;
  if (createDeal) {
    const closeDate = new Date();
    closeDate.setDate(closeDate.getDate() + 30);
    createdDeal = {
      id: generateId('dl'),
      title: dealTitle ?? `${company.name} Opportunity`,
      companyId: company.id,
      companyName: company.name,
      contactId: contact.id,
      contactName: contact.name,
      stage: 'Qualification',
      value: lead.estimatedValue || 0,
      probability: 35,
      expectedCloseDate: closeDate.toISOString().slice(0, 10),
      owner: req.user!.name,
      ownerId: req.user!.id,
      notes: lead.notes,
      createdAt: now,
      updatedAt: now,
    };
    const newDeal = createdDeal;
    await mutateCollection<Deal[]>('deals', SEED_DEALS, (list) => [newDeal, ...list]);
  }

  let updatedLead: Lead = lead;
  await mutateCollection<Lead[]>('leads', SEED_LEADS, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updatedLead = {
        ...item,
        status: 'Converted',
        convertedContactId: contact.id,
        convertedCompanyId: company!.id,
        updatedAt: now,
      };
      return updatedLead;
    }),
  );

  const activity: Activity = {
    id: generateId('act'),
    type: 'Note',
    subject: `Lead converted to customer: ${lead.name}`,
    description: createdDeal
      ? `Created contact ${contact.name}, linked company ${company.name}, and opened deal "${createdDeal.title}".`
      : `Created contact ${contact.name} and linked to company ${company.name}.`,
    relatedType: 'contact',
    relatedId: contact.id,
    relatedName: contact.name,
    occurredAt: now,
    owner: req.user!.name,
    ownerId: req.user!.id,
    createdAt: now,
  };
  await mutateCollection<Activity[]>('activities', SEED_ACTIVITIES, (list) => [activity, ...list]);

  res.status(201).json({ lead: updatedLead, contact, company, deal: createdDeal });
});

// ---------- Contacts CRUD ----------
crmRouter.get('/contacts', async (_req, res) => {
  const contacts = await readCollection<Contact[]>('contacts', SEED_CONTACTS);
  res.json({ items: contacts });
});

crmRouter.post('/contacts', async (req: AuthenticatedRequest, res) => {
  const parsed = contactInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid contact fields' });
    return;
  }
  const companies = await readCollection<Company[]>('companies', SEED_COMPANIES);
  const linkedCompany = companies.find((c) => c.id === parsed.data.companyId);
  const now = new Date().toISOString();
  const contact: Contact = {
    id: generateId('cnt'),
    ...parsed.data,
    companyId: linkedCompany?.id ?? parsed.data.companyId,
    companyName: linkedCompany?.name ?? parsed.data.companyName,
    ownerId: req.user!.id,
    createdAt: now,
    updatedAt: now,
  };
  await mutateCollection<Contact[]>('contacts', SEED_CONTACTS, (list) => [contact, ...list]);
  res.status(201).json({ item: contact });
});

crmRouter.put('/contacts/:id', async (req, res) => {
  const parsed = contactInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid contact fields' });
    return;
  }
  const companies = await readCollection<Company[]>('companies', SEED_COMPANIES);
  const linkedCompany = companies.find((c) => c.id === parsed.data.companyId);
  const { id } = req.params;
  let updated: Contact | null = null;
  await mutateCollection<Contact[]>('contacts', SEED_CONTACTS, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updated = {
        ...item,
        ...parsed.data,
        companyId: linkedCompany?.id ?? parsed.data.companyId,
        companyName: linkedCompany?.name ?? parsed.data.companyName,
        updatedAt: new Date().toISOString(),
      };
      return updated;
    }),
  );
  if (!updated) {
    res.status(404).json({ error: 'Contact not found.' });
    return;
  }
  res.json({ item: updated });
});

crmRouter.delete('/contacts/:id', async (req, res) => {
  const { id } = req.params;
  let removed = false;
  await mutateCollection<Contact[]>('contacts', SEED_CONTACTS, (list) => {
    const next = list.filter((item) => item.id !== id);
    removed = next.length < list.length;
    return next;
  });
  if (!removed) {
    res.status(404).json({ error: 'Contact not found.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Companies CRUD ----------
crmRouter.get('/companies', async (_req, res) => {
  const companies = await readCollection<Company[]>('companies', SEED_COMPANIES);
  res.json({ items: companies });
});

crmRouter.post('/companies', async (req: AuthenticatedRequest, res) => {
  const parsed = companyInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid company fields' });
    return;
  }
  const now = new Date().toISOString();
  const website =
    parsed.data.website && !/^https?:\/\//i.test(parsed.data.website)
      ? `https://${parsed.data.website}`
      : parsed.data.website;
  const company: Company = {
    id: generateId('cmp'),
    ...parsed.data,
    website,
    ownerId: req.user!.id,
    createdAt: now,
    updatedAt: now,
  };
  await mutateCollection<Company[]>('companies', SEED_COMPANIES, (list) => [company, ...list]);
  res.status(201).json({ item: company });
});

crmRouter.put('/companies/:id', async (req, res) => {
  const parsed = companyInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid company fields' });
    return;
  }
  const { id } = req.params;
  const website =
    parsed.data.website && !/^https?:\/\//i.test(parsed.data.website)
      ? `https://${parsed.data.website}`
      : parsed.data.website;
  let updated: Company | null = null;
  await mutateCollection<Company[]>('companies', SEED_COMPANIES, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updated = { ...item, ...parsed.data, website, updatedAt: new Date().toISOString() };
      return updated;
    }),
  );
  if (!updated) {
    res.status(404).json({ error: 'Company not found.' });
    return;
  }
  await mutateCollection<Contact[]>('contacts', SEED_CONTACTS, (contacts) =>
    contacts.map((c) => (c.companyId === id ? { ...c, companyName: updated!.name } : c)),
  );
  res.json({ item: updated });
});

crmRouter.delete('/companies/:id', async (req, res) => {
  const { id } = req.params;
  let removed = false;
  await mutateCollection<Company[]>('companies', SEED_COMPANIES, (list) => {
    const next = list.filter((item) => item.id !== id);
    removed = next.length < list.length;
    return next;
  });
  if (!removed) {
    res.status(404).json({ error: 'Company not found.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Deals / Pipeline CRUD ----------
crmRouter.get('/deals', async (_req, res) => {
  const deals = await readCollection<Deal[]>('deals', SEED_DEALS);
  res.json({ items: deals });
});

crmRouter.post('/deals', async (req: AuthenticatedRequest, res) => {
  const parsed = dealInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid deal fields' });
    return;
  }
  const [companies, contacts] = await Promise.all([
    readCollection<Company[]>('companies', SEED_COMPANIES),
    readCollection<Contact[]>('contacts', SEED_CONTACTS),
  ]);
  const company = companies.find((c) => c.id === parsed.data.companyId);
  const contact = contacts.find((c) => c.id === parsed.data.contactId);
  const now = new Date().toISOString();
  const deal: Deal = {
    id: generateId('dl'),
    ...parsed.data,
    companyId: company?.id ?? parsed.data.companyId,
    companyName: company?.name ?? parsed.data.companyName,
    contactId: contact?.id ?? parsed.data.contactId,
    contactName: contact?.name ?? parsed.data.contactName,
    owner: parsed.data.owner || req.user!.name,
    ownerId: req.user!.id,
    createdAt: now,
    updatedAt: now,
  };
  await mutateCollection<Deal[]>('deals', SEED_DEALS, (list) => [deal, ...list]);
  res.status(201).json({ item: deal });
});

crmRouter.put('/deals/:id', async (req, res) => {
  const parsed = dealInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid deal fields' });
    return;
  }
  const [companies, contacts] = await Promise.all([
    readCollection<Company[]>('companies', SEED_COMPANIES),
    readCollection<Contact[]>('contacts', SEED_CONTACTS),
  ]);
  const company = companies.find((c) => c.id === parsed.data.companyId);
  const contact = contacts.find((c) => c.id === parsed.data.contactId);
  const { id } = req.params;
  let updated: Deal | null = null;
  await mutateCollection<Deal[]>('deals', SEED_DEALS, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updated = {
        ...item,
        ...parsed.data,
        companyId: company?.id ?? parsed.data.companyId,
        companyName: company?.name ?? parsed.data.companyName,
        contactId: contact?.id ?? parsed.data.contactId,
        contactName: contact?.name ?? parsed.data.contactName,
        owner: parsed.data.owner || item.owner,
        updatedAt: new Date().toISOString(),
      };
      return updated;
    }),
  );
  if (!updated) {
    res.status(404).json({ error: 'Deal not found.' });
    return;
  }
  res.json({ item: updated });
});

crmRouter.patch('/deals/:id/stage', async (req, res) => {
  const stageCheck = dealStageEnum.safeParse(req.body?.stage);
  if (!stageCheck.success) {
    res.status(400).json({ error: 'Invalid pipeline stage.' });
    return;
  }
  const defaultProb: Record<DealStage, number> = {
    Discovery: 20,
    Qualification: 35,
    Proposal: 55,
    Negotiation: 80,
    Won: 100,
    Lost: 0,
  };
  const { id } = req.params;
  let updated: Deal | null = null;
  await mutateCollection<Deal[]>('deals', SEED_DEALS, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updated = {
        ...item,
        stage: stageCheck.data,
        probability: defaultProb[stageCheck.data],
        updatedAt: new Date().toISOString(),
      };
      return updated;
    }),
  );
  if (!updated) {
    res.status(404).json({ error: 'Deal not found.' });
    return;
  }
  res.json({ item: updated });
});

crmRouter.delete('/deals/:id', async (req, res) => {
  const { id } = req.params;
  let removed = false;
  await mutateCollection<Deal[]>('deals', SEED_DEALS, (list) => {
    const next = list.filter((item) => item.id !== id);
    removed = next.length < list.length;
    return next;
  });
  if (!removed) {
    res.status(404).json({ error: 'Deal not found.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Activities CRUD ----------
crmRouter.get('/activities', async (_req, res) => {
  const activities = await readCollection<Activity[]>('activities', SEED_ACTIVITIES);
  res.json({
    items: [...activities].sort(
      (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
    ),
  });
});

crmRouter.post('/activities', async (req: AuthenticatedRequest, res) => {
  const parsed = activityInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid activity fields' });
    return;
  }
  const now = new Date().toISOString();
  const activity: Activity = {
    id: generateId('act'),
    ...parsed.data,
    occurredAt: parsed.data.occurredAt || now,
    followUpDate: parsed.data.followUpDate || undefined,
    owner: parsed.data.owner || req.user!.name,
    ownerId: req.user!.id,
    createdAt: now,
  };
  await mutateCollection<Activity[]>('activities', SEED_ACTIVITIES, (list) => [activity, ...list]);
  res.status(201).json({ item: activity });
});

crmRouter.patch('/activities/:id/follow-up', async (req, res) => {
  const { id } = req.params;
  const completed = Boolean(req.body?.completedFollowUp);
  let updated: Activity | null = null;
  await mutateCollection<Activity[]>('activities', SEED_ACTIVITIES, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updated = { ...item, completedFollowUp: completed };
      return updated;
    }),
  );
  if (!updated) {
    res.status(404).json({ error: 'Activity not found.' });
    return;
  }
  res.json({ item: updated });
});

crmRouter.delete('/activities/:id', async (req, res) => {
  const { id } = req.params;
  let removed = false;
  await mutateCollection<Activity[]>('activities', SEED_ACTIVITIES, (list) => {
    const next = list.filter((item) => item.id !== id);
    removed = next.length < list.length;
    return next;
  });
  if (!removed) {
    res.status(404).json({ error: 'Activity not found.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Tasks CRUD ----------
crmRouter.get('/tasks', async (_req, res) => {
  const tasks = await readCollection<TaskItem[]>('tasks', SEED_TASKS);
  res.json({ items: [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate)) });
});

crmRouter.post('/tasks', async (req: AuthenticatedRequest, res) => {
  const parsed = taskInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid task fields' });
    return;
  }
  const now = new Date().toISOString();
  const task: TaskItem = {
    id: generateId('tsk'),
    ...parsed.data,
    ownerId: req.user!.id,
    createdAt: now,
    updatedAt: now,
  };
  await mutateCollection<TaskItem[]>('tasks', SEED_TASKS, (list) => [task, ...list]);
  res.status(201).json({ item: task });
});

crmRouter.put('/tasks/:id', async (req, res) => {
  const parsed = taskInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid task fields' });
    return;
  }
  const { id } = req.params;
  let updated: TaskItem | null = null;
  await mutateCollection<TaskItem[]>('tasks', SEED_TASKS, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updated = { ...item, ...parsed.data, updatedAt: new Date().toISOString() };
      return updated;
    }),
  );
  if (!updated) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  res.json({ item: updated });
});

crmRouter.patch('/tasks/:id/status', async (req, res) => {
  const check = taskStatusEnum.safeParse(req.body?.status);
  if (!check.success) {
    res.status(400).json({ error: 'Invalid task status.' });
    return;
  }
  const { id } = req.params;
  let updated: TaskItem | null = null;
  await mutateCollection<TaskItem[]>('tasks', SEED_TASKS, (list) =>
    list.map((item) => {
      if (item.id !== id) return item;
      updated = { ...item, status: check.data, updatedAt: new Date().toISOString() };
      return updated;
    }),
  );
  if (!updated) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  res.json({ item: updated });
});

crmRouter.delete('/tasks/:id', async (req, res) => {
  const { id } = req.params;
  let removed = false;
  await mutateCollection<TaskItem[]>('tasks', SEED_TASKS, (list) => {
    const next = list.filter((item) => item.id !== id);
    removed = next.length < list.length;
    return next;
  });
  if (!removed) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  res.json({ ok: true });
});

// ---------- Reports & Analytics ----------
crmRouter.get('/reports/analytics', async (_req, res) => {
  const [leads, contacts, companies, deals] = await Promise.all([
    readCollection<Lead[]>('leads', SEED_LEADS),
    readCollection<Contact[]>('contacts', SEED_CONTACTS),
    readCollection<Company[]>('companies', SEED_COMPANIES),
    readCollection<Deal[]>('deals', SEED_DEALS),
  ]);

  const wonDeals = deals.filter((d) => d.stage === 'Won');
  const lostDeals = deals.filter((d) => d.stage === 'Lost');
  const activeDeals = deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
  const totalWon = wonDeals.reduce((sum, d) => sum + d.value, 0);
  const totalActive = activeDeals.reduce((sum, d) => sum + d.value, 0);
  const closedCount = wonDeals.length + lostDeals.length;

  const sources = Array.from(new Set(leads.map((l) => l.source)));
  const leadBySource = sources.map((source) => {
    const subset = leads.filter((l) => l.source === source);
    const converted = subset.filter((l) => l.status === 'Converted').length;
    return {
      source,
      count: subset.length,
      converted,
      value: subset.reduce((s, l) => s + l.estimatedValue, 0),
      conversionRate: subset.length > 0 ? Math.round((converted / subset.length) * 1000) / 10 : 0,
    };
  });

  const months = monthLabelsLast(6);
  const salesPerformance = months.map((m, idx) => {
    const matchedWon = wonDeals.filter(
      (d) => monthKeyFromIso(d.expectedCloseDate || d.updatedAt) === m.key,
    );
    return {
      month: m.label,
      revenue: matchedWon.reduce((s, d) => s + d.value, 0),
      target: 45000 + idx * 6000,
      deals: matchedWon.length,
    };
  });

  const customerGrowth = months.map((m) => ({
    month: m.label,
    contacts: contacts.filter((c) => monthKeyFromIso(c.createdAt) <= m.key).length,
    companies: companies.filter((c) => monthKeyFromIso(c.createdAt) <= m.key).length,
  }));

  const stages: DealStage[] = [
    'Discovery',
    'Qualification',
    'Proposal',
    'Negotiation',
    'Won',
    'Lost',
  ];
  const dealStageAnalysis = stages.map((stage) => {
    const subset = deals.filter((d) => d.stage === stage);
    return {
      stage,
      count: subset.length,
      value: subset.reduce((s, d) => s + d.value, 0),
      avgProbability:
        subset.length > 0
          ? Math.round(subset.reduce((s, d) => s + d.probability, 0) / subset.length)
          : 0,
    };
  });

  const owners = Array.from(new Set(deals.map((d) => d.owner || 'Unassigned')));
  const ownerPerformance = owners.map((owner) => {
    const subset = deals.filter((d) => (d.owner || 'Unassigned') === owner);
    return {
      owner,
      wonValue: subset.filter((d) => d.stage === 'Won').reduce((s, d) => s + d.value, 0),
      activeValue: subset
        .filter((d) => d.stage !== 'Won' && d.stage !== 'Lost')
        .reduce((s, d) => s + d.value, 0),
      dealsCount: subset.length,
    };
  });

  const convertedLeads = leads.filter((l) => l.status === 'Converted').length;

  const analytics: ReportsAnalytics = {
    summary: {
      totalRevenueWon: totalWon,
      activePipelineValue: totalActive,
      averageDealSize:
        deals.length > 0
          ? Math.round((totalWon + totalActive) / (wonDeals.length + activeDeals.length || 1))
          : 0,
      winRate: closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 1000) / 10 : 0,
      leadConversionRate:
        leads.length > 0 ? Math.round((convertedLeads / leads.length) * 1000) / 10 : 0,
      totalLeads: leads.length,
      totalContacts: contacts.length,
      totalCompanies: companies.length,
    },
    leadBySource: leadBySource.sort((a, b) => b.value - a.value),
    salesPerformance,
    customerGrowth,
    dealStageAnalysis,
    ownerPerformance: ownerPerformance.sort((a, b) => b.wonValue - a.wonValue),
  };

  res.json(analytics);
});

// ---------- Settings ----------
crmRouter.get('/settings', async (_req, res) => {
  const settings = await readCollection<AppSettings>('settings', SEED_SETTINGS);
  res.json({ settings });
});

crmRouter.put('/settings', async (req, res) => {
  const parsed = settingsInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid settings' });
    return;
  }
  const updated: AppSettings = {
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };
  await writeCollection<AppSettings>('settings', updated);
  res.json({ settings: updated });
});
