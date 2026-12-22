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
  },
  {
    id: 'cmp_aldertree',
    name: 'Aldertree Architecture',
    industry: 'Professional Services',
    size: '50–100',
    location: 'Boston, MA',
    website: 'https://aldertree.example.com',
    primaryContact: 'Hannah Lindholm',
    annualRevenue: 9800000,
    notes: 'Migrating legacy spreadsheets into ClientSphere for commercial bid tracking.',
    ownerId: DEMO_USER_ID,
    createdAt: monthsAgoDate(3, 12),
    updatedAt: daysAgo(2),
  },
  {
    id: 'cmp_northwood',
    name: 'Northwood Energy',
    industry: 'Clean Infrastructure',
    size: '500–1,000',
    location: 'Denver, CO',
    website: 'https://northwood.example.com',
    primaryContact: 'David Okafor',
    annualRevenue: 84000000,
    notes: 'Key stakeholder committee reviewing multi-region rollout timeline and SSO security.',
    ownerId: DEMO_USER_ID,
    createdAt: monthsAgoDate(2, 5),
    updatedAt: daysAgo(1),
  },
  {
    id: 'cmp_kestrel',
    name: 'Kestrel Precision Mfg',
    industry: 'Manufacturing',
    size: '200–500',
    location: 'Chicago, IL',
    website: 'https://kestrelmfg.example.com',
    primaryContact: 'Clara Morales',
    annualRevenue: 51000000,
    notes: 'Interested in automated pipeline reporting for distributor sales engineers.',
    ownerId: DEMO_USER_ID,
    createdAt: monthsAgoDate(1, 21),
    updatedAt: daysAgo(3),
  },
  {
    id: 'cmp_meadowbrook',
    name: 'Meadowbrook Health',
    industry: 'Healthcare Services',
    size: '100–250',
    location: 'Minneapolis, MN',
    website: 'https://meadowbrook.example.com',
    primaryContact: 'Samuel Brooks',
    annualRevenue: 27000000,
    notes: 'Clinic network evaluating partner relationship workflows and follow-up cadences.',
    ownerId: DEMO_USER_ID,
    createdAt: monthsAgoDate(0, 10),
    updatedAt: daysAgo(5),
  },
];

export const SEED_CONTACTS: Contact[] = [
  {
    id: 'cnt_marcus',
    name: 'Marcus Chen',
    email: 'marcus.chen@harborline.example.com',
    phone: '+1 (206) 555-0148',
    companyId: 'cmp_harborline',
    companyName: 'Harborline Logistics',
    jobTitle: 'VP of Commercial Operations',
    address: '901 Fifth Ave, Seattle, WA 98164',
    tags: ['Executive Sponsor', 'Renewal', 'Enterprise'],
    notes: 'Prefers concise quarterly business reviews with margin impact summaries.',
    avatarUrl: '/src/assets/images/avatar_marcus_chen_1797833734976.jpg',
    ownerId: DEMO_USER_ID,
