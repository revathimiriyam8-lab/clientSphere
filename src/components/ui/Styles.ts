import type { LeadStatus, PriorityLevel, TaskStatus } from '../../types/crm.ts';

export function statusColorClass(status: LeadStatus | TaskStatus | string): string {
  switch (status) {
    case 'Converted':
    case 'Completed':
    case 'Won':
      return 'text-[#1c5e3f] dark:text-[#6fd1a2] font-medium';
    case 'Proposal':
    case 'Negotiation':
    case 'In Progress':
      return 'text-[#8c5a18] dark:text-[#e5b567] font-medium';
    case 'Qualified':
    case 'Contacted':
    case 'Qualification':
      return 'text-[#2b4c3d] dark:text-[#a8c7b8] font-medium';
    case 'Lost':
      return 'text-[#9e2a2b] dark:text-[#f29696] font-medium';
    case 'Pending':
    case 'New':
    case 'Discovery':
    default:
      return 'text-[#4e5651] dark:text-[#b2bfb7] font-medium';
  }
}
