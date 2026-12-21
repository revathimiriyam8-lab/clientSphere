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
