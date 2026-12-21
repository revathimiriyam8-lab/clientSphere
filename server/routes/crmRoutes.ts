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
