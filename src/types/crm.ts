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

