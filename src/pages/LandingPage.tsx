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

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#e3ddd0] bg-[#f7f5ef] px-6 py-4 flex flex-col gap-3 text-sm">
            <a href="#capabilities" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-[#3a403c]">Capabilities</a>
            <a href="#workflow" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-[#3a403c]">Workflow</a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-[#3a403c]">Contact</a>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateAuth('login');
                }}
                className="py-1.5 text-left font-medium text-[#122c20] cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#286148] mb-4">
                Client Relationship Management · Built for Revenue Teams
              </p>
              <h1
                className="font-[var(--font-display)] text-[#122c20] leading-[1.08] tracking-tight"
                style={{ fontSize: 'clamp(2.35rem, 4.1vw, 3.6rem)' }}
              >
                Every customer relationship in one quiet ledger.
              </h1>
              <p className="mt-5 text-base text-[#3a403c] leading-relaxed max-w-xl">
                ClientSphere brings leads, contacts, company accounts, drag-and-drop pipelines,
                communication timelines, and revenue analytics into one fast workspace backed by
                portable local JSON storage.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={isAuthenticated ? onOpenWorkspace : () => onNavigateAuth('register')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#f7f5ef] bg-[#183a2b] hover:bg-[#122c20] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isAuthenticated ? 'Enter Workspace' : 'Create Free Workspace'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={demoBusy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#183a2b] bg-white border border-[#d6cfc0] hover:bg-[#ece7dc]/60 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {demoBusy ? 'Opening Demo...' : 'Explore Live Demo'}
                </button>
              </div>
              <p className="mt-4 text-xs text-[#5f6661]">
                No credit card required · Full CSV &amp; JSON portability · Instant sample workspace
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-[#ddd6c7] bg-[#183a2b]">
