import type {
  Activity,
  AppSettings,
  Company,
  Contact,
  Deal,
  Lead,
  TaskItem,
} from '../src/types/crm.ts';

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function monthsAgoDate(monthsAgo: number, day = 14): string {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(day);
  return d.toISOString();
}

export const DEMO_USER_ID = 'usr_demo_elena';

export const SEED_SETTINGS: AppSettings = {
  companyName: 'ClientSphere Partners',
  companyDomain: 'clientsphere.io',
  companyAddress: '410 Montgomery Street, Suite 1200, San Francisco, CA',
  currency: 'USD',
  fiscalYearStart: 'January',
  defaultLeadSource: 'Website',
  theme: 'ivory',
  compactTables: false,
  weeklyDigestEmail: true,
  followUpReminderDays: 3,
  updatedAt: daysAgo(2),
};

export const SEED_COMPANIES: Company[] = [
  {
    id: 'cmp_harborline',
    name: 'Harborline Logistics',
    industry: 'Supply Chain',
    size: '250–500',
    location: 'Seattle, WA',
    website: 'https://harborline.example.com',
    primaryContact: 'Marcus Chen',
    annualRevenue: 42000000,
    notes: 'Multi-year enterprise renewal scheduled for Q2. Focused on freight visibility dashboards.',
    ownerId: DEMO_USER_ID,
    createdAt: monthsAgoDate(5, 8),
    updatedAt: daysAgo(4),
  },
  {
    id: 'cmp_verbena',
    name: 'Verbena Botanicals',
    industry: 'Consumer Goods',
    size: '50–200',
    location: 'Portland, OR',
    website: 'https://verbena.example.com',
    primaryContact: 'Priya Nair',
    annualRevenue: 16500000,
    notes: 'Expanding wholesale account coverage across 14 regional retail distributors.',
    ownerId: DEMO_USER_ID,
    createdAt: monthsAgoDate(4, 19),
    updatedAt: daysAgo(6),
