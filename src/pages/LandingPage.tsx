import React, { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Avatar } from '../components/ui/Avatar.tsx';
import { useToast } from '../components/ui/Toast.tsx';

interface LandingPageProps {
  onNavigateAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => Promise<void>;
  isAuthenticated: boolean;
  onOpenWorkspace: () => void;
}

const CAPABILITIES = [
  {
    number: '01',
    title: 'Lead Capture & Conversion',
    body: 'Track incoming prospects by source, priority, and estimated contract value. Filter, sort, and convert qualified leads into linked contacts, companies, and pipeline deals in one action.',
    span: 'lg:col-span-2',
  },
  {
    number: '02',
    title: 'Visual Deal Pipeline',
    body: 'Drag opportunities across Discovery, Qualification, Proposal, Negotiation, Won, and Lost stages with weighted revenue totals calculated automatically.',
    span: 'lg:col-span-1',
  },
  {
    number: '03',
    title: 'Account & Contact Directory',
    body: 'Group multiple stakeholders under each company profile with full interaction timelines, roles, tags, and contact details searchable in milliseconds.',
    span: 'lg:col-span-1',
  },
  {
    number: '04',
    title: 'Calls, Follow-Ups & Task Calendar',
    body: 'Log meetings, emails, calls, and internal notes against any record. Schedule reminders and review overdue deliverables on a monthly calendar.',
    span: 'lg:col-span-2',
  },
];

export function LandingPage({
  onNavigateAuth,
  onEnterDemo,
  isAuthenticated,
  onOpenWorkspace,
}: LandingPageProps) {
  const { notify } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [deskImgFailed, setDeskImgFailed] = useState(false);

  const [contactForm, setContactForm] = useState({ name: '', email: '', company: '', message: '' });
  const [contactError, setContactError] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const handleDemo = async () => {
    setDemoBusy(true);
    try {
      await onEnterDemo();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to start demo workspace.', 'error');
    } finally {
      setDemoBusy(false);
    }
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (!contactForm.name.trim() || !contactForm.email.trim()) {
      setContactError('Please enter your name and work email.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    setContactSent(true);
    notify('Inquiry received. Our team will follow up within one business day.');
  };

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#1c1f1d] flex flex-col">
      <header className="sticky top-0 z-40 bg-[#f7f5ef]/95 backdrop-blur-sm border-b border-[#e3ddd0]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-[var(--font-display)] text-xl font-medium tracking-tight text-[#122c20] whitespace-nowrap shrink-0"
          >
            ClientSphere
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#3a403c]">
            <a href="#capabilities" className="hover:text-[#122c20] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-[#122c20] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#contact" className="hover:text-[#122c20] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => onNavigateAuth('login')}
                className="hover:text-[#122c20] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={isAuthenticated ? onOpenWorkspace : () => onNavigateAuth('register')}
              className="px-4 py-2 text-sm font-medium text-[#f7f5ef] bg-[#183a2b] hover:bg-[#122c20] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-[#122c20] rounded-lg hover:bg-[#ece7dc] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
