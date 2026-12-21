export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Proposal'
  | 'Converted'
  | 'Lost';

export type PriorityLevel = 'Low' | 'Medium' | 'High';

export type LeadSource =
  | 'Website'
  | 'Referral'
  | 'Cold Outreach'
  | 'LinkedIn'
  | 'Conference'
  | 'Partner';

export type DealStage =
  | 'Discovery'
  | 'Qualification'
  | 'Proposal'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export type ActivityType = 'Call' | 'Meeting' | 'Email' | 'Note';

export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export type ThemePreference = 'ivory' | 'forest-dark';

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: string;
  title: string;
  phone: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  source: LeadSource;
  status: LeadStatus;
  priority: PriorityLevel;
  estimatedValue: number;
  notes: string;
  ownerId: string;
  convertedContactId?: string;
  convertedCompanyId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  companyId: string;
  companyName: string;
  jobTitle: string;
  address: string;
  tags: string[];
  notes: string;
  avatarUrl?: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  size: string;
  location: string;
  website: string;
  primaryContact: string;
  annualRevenue: number;
  notes: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Deal {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  contactId: string;
  contactName: string;
  stage: DealStage;
  value: number;
  probability: number;
  expectedCloseDate: string;
  owner: string;
  ownerId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  subject: string;
  description: string;
  relatedType: 'lead' | 'contact' | 'deal' | 'company';
  relatedId: string;
  relatedName: string;
  occurredAt: string;
  followUpDate?: string;
  completedFollowUp?: boolean;
  owner: string;
  ownerId: string;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  priority: PriorityLevel;
  status: TaskStatus;
  dueDate: string;
  assignee: string;
  relatedType?: 'lead' | 'contact' | 'deal' | 'company' | 'none';
  relatedId?: string;
  relatedName?: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  companyName: string;
  companyDomain: string;
  companyAddress: string;
  currency: string;
  fiscalYearStart: string;
  defaultLeadSource: LeadSource;
  theme: ThemePreference;
  compactTables: boolean;
  weeklyDigestEmail: boolean;
  followUpReminderDays: number;
  updatedAt: string;
}

export interface DashboardSummary {
  metrics: {
    totalCustomers: number;
    totalLeads: number;
    activeDeals: number;
    pendingTasks: number;
    overdueTasks: number;
    totalPipelineValue: number;
    weightedPipelineValue: number;
    wonRevenue: number;
    conversionRate: number;
  };
  monthlySales: Array<{
    month: string;
    won: number;
    pipeline: number;
    dealsClosed: number;
  }>;
  pipelineByStage: Array<{
    stage: DealStage;
    count: number;
    value: number;
  }>;
  leadStatusBreakdown: Array<{
    status: LeadStatus;
    count: number;
  }>;
  recentActivities: Activity[];
