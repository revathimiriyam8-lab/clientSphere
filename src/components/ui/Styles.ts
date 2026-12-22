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

export function priorityColorClass(priority: PriorityLevel): string {
  switch (priority) {
    case 'High':
      return 'text-[#9e2a2b] dark:text-[#f29696] font-medium';
    case 'Medium':
      return 'text-[#8c5a18] dark:text-[#e5b567] font-medium';
    case 'Low':
    default:
      return 'text-[#555d58] dark:text-[#9eb0a5]';
  }
}

export const inputBaseClass =
  'w-full px-3 py-2 text-sm bg-white dark:bg-[#101c16] text-[#1c1f1d] dark:text-[#ecebe6] placeholder:text-[#7a827d] dark:placeholder:text-[#76877d] border border-[#d6cfc0] dark:border-[#2e4339] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1f4b38]/30 dark:focus:ring-[#58a882]/40 focus:border-[#1f4b38] dark:focus:border-[#58a882] transition-colors';

export const labelBaseClass =
  'block text-xs font-medium text-[#3a403c] dark:text-[#c7d3cb] mb-1.5';

export const primaryButtonClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#f7f5ef] bg-[#183a2b] hover:bg-[#122c20] dark:bg-[#2a6249] dark:hover:bg-[#337457] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';

export const secondaryButtonClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#1c1f1d] dark:text-[#e6ebe8] bg-white dark:bg-[#16251e] border border-[#d6cfc0] dark:border-[#2e4339] hover:bg-[#f7f5ef] dark:hover:bg-[#1f3229] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60';
