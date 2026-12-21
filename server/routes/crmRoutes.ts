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
