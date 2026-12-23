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
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_crm_studio_1797833736334.jpg"
                    alt="Minimalist executive workspace with forest green seating and oak table"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-end p-8 bg-gradient-to-br from-[#183a2b] via-[#122c20] to-[#0c1f16]">
                    <p className="text-[#f7f5ef] font-[var(--font-display)] text-2xl max-w-md">
                      Structured pipeline governance for modern sales teams.
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0c1f16]/75 via-[#0c1f16]/25 to-transparent flex items-end p-6">
                  <p className="text-xs text-[#f7f5ef]/90">
                    Harborline Logistics · Northwood Energy · Verbena Botanicals — managed in ClientSphere
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-[#e0d9ca] grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-[var(--font-mono)] tabular-nums text-2xl font-medium text-[#122c20]">9 Modules</p>
              <p className="mt-1 text-sm text-[#5f6661]">Unified under one clean sidebar</p>
            </div>
            <div>
              <p className="font-[var(--font-mono)] tabular-nums text-2xl font-medium text-[#122c20]">1-Click</p>
              <p className="mt-1 text-sm text-[#5f6661]">Lead to contact, company &amp; deal conversion</p>
            </div>
            <div>
              <p className="font-[var(--font-mono)] tabular-nums text-2xl font-medium text-[#122c20]">6 Stages</p>
              <p className="mt-1 text-sm text-[#5f6661]">Drag-and-drop Kanban sales pipeline</p>
            </div>
            <div>
              <p className="font-[var(--font-mono)] tabular-nums text-2xl font-medium text-[#122c20]">CSV &amp; JSON</p>
              <p className="mt-1 text-sm text-[#5f6661]">Atomic file persistence &amp; exports</p>
            </div>
          </div>
        </section>

        <section id="capabilities" className="bg-white border-y border-[#e3ddd0] py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#286148] mb-2">Core Platform</p>
              <h2 className="font-[var(--font-display)] text-3xl sm:text-4xl text-[#122c20] tracking-tight">
                Structured tools for every stage of the customer lifecycle.
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.number}
                  className={`${cap.span} p-7 rounded-xl border border-[#e3ddd0] bg-[#fdfcf9] flex flex-col justify-between min-h-[200px]`}
                >
                  <div>
                    <span className="font-[var(--font-mono)] text-xs text-[#286148]">{cap.number}.</span>
                    <h3 className="mt-3 text-xl font-semibold text-[#122c20]">{cap.title}</h3>
                    <p className="mt-3 text-sm text-[#4a514c] leading-relaxed max-w-xl">{cap.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="workflow" className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#ddd6c7] bg-[#ece7dc]">
                {!deskImgFailed ? (
                  <img
                    src="/src/assets/images/feature_workspace_desk_1797833736811.jpg"
                    alt="Sales director desk with forest green fountain pen and warm ivory linen mat"
                    referrerPolicy="no-referrer"
                    onError={() => setDeskImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-10 bg-[#183a2b] text-[#f7f5ef]">
                    <span className="font-[var(--font-display)] text-2xl">Clarity before volume.</span>
                  </div>
                )}
              </div>
            </div>
            <div className="lg:col-span-6">
              <p className="text-xs font-medium text-[#286148] mb-2">How Teams Run ClientSphere</p>
              <h2 className="font-[var(--font-display)] text-3xl text-[#122c20] tracking-tight">
                Replace fragmented spreadsheets with repeatable weekly execution.
              </h2>
              <div className="mt-8 space-y-6 divide-y divide-[#e3ddd0]">
                <div className="pt-0">
                  <h3 className="text-base font-semibold text-[#122c20]">01. Qualify &amp; convert incoming leads</h3>
                  <p className="mt-1.5 text-sm text-[#4a514c] leading-relaxed">
                    Capture inquiries, prioritize high-value accounts, and convert qualified leads
                    into customer contacts without re-entering company details.
                  </p>
                </div>
                <div className="pt-6">
                  <h3 className="text-base font-semibold text-[#122c20]">02. Keep follow-ups and overdue tasks visible</h3>
                  <p className="mt-1.5 text-sm text-[#4a514c] leading-relaxed">
                    Every call, meeting, email, and note anchors directly to the related lead,
                    contact, or deal with reminders surfaced on your dashboard.
                  </p>
                </div>
                <div className="pt-6">
                  <h3 className="text-base font-semibold text-[#122c20]">03. Audit pipeline health and export cleanly</h3>
                  <p className="mt-1.5 text-sm text-[#4a514c] leading-relaxed">
                    Review lead source ROI, win rates, monthly closed revenue, and customer growth
                    with formula-safe CSV and structured JSON downloads.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-20 pt-14 border-t border-[#e0d9ca] grid md:grid-cols-2 gap-10">
            <blockquote className="flex flex-col justify-between p-7 bg-white border border-[#e3ddd0] rounded-xl">
              <p className="text-base text-[#1c1f1d] leading-relaxed">
                “Moving from regional spreadsheets into ClientSphere cut our Monday pipeline review
                from ninety minutes to twenty. Every renewal stakeholder and signed quote sits in
                one clean thread.”
              </p>
              <footer className="mt-6 flex items-center gap-3.5">
                <Avatar name="Marcus Chen" src="/src/assets/images/avatar_marcus_chen_1797833734976.jpg" sizeClass="w-11 h-11 text-sm" />
                <div>
                  <p className="text-sm font-semibold text-[#122c20]">Marcus Chen</p>
                  <p className="text-xs text-[#5f6661]">VP of Commercial Operations · Harborline Logistics</p>
                </div>
              </footer>
            </blockquote>

            <blockquote className="flex flex-col justify-between p-7 bg-white border border-[#e3ddd0] rounded-xl">
              <p className="text-base text-[#1c1f1d] leading-relaxed">
                “We needed a CRM that kept data portable in plain CSV and JSON files without forcing
                a complex consulting project. Our account managers adopted the Kanban board the same
                afternoon.”
              </p>
              <footer className="mt-6 flex items-center gap-3.5">
                <Avatar name="Priya Nair" src="/src/assets/images/avatar_priya_nair_1797833736680.jpg" sizeClass="w-11 h-11 text-sm" />
                <div>
                  <p className="text-sm font-semibold text-[#122c20]">Priya Nair</p>
                  <p className="text-xs text-[#5f6661]">Director of Operations · Verbena Botanicals</p>
                </div>
              </footer>
            </blockquote>
          </div>
        </section>

        <section id="contact" className="max-w-7xl mx-auto px-6 py-20 border-t border-[#e0d9ca]">
          <div className="grid lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#286148] mb-2">Contact Sales</p>
              <h2 className="font-[var(--font-display)] text-3xl text-[#122c20] tracking-tight">
                Plan your rollout with our team.
              </h2>
              <p className="mt-4 text-sm text-[#4a514c] leading-relaxed">
                Have questions about migrating CSV contact lists, configuring team permissions, or
                running a guided demo? Leave a note and we will respond within one business day.
              </p>
              <p className="mt-6 text-sm text-[#3a403c]">
                Direct desk · <span className="font-medium">hello@clientsphere.io</span>
              </p>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#e3ddd0] rounded-xl p-7">
              {contactSent ? (
                <div className="py-8 text-center">
                  <h3 className="text-lg font-semibold text-[#122c20]">Thank you for reaching out</h3>
                  <p className="mt-2 text-sm text-[#4a514c]">
                    We received your note from <span className="font-medium">{contactForm.email}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSent(false);
                      setContactForm({ name: '', email: '', company: '', message: '' });
                    }}
                    className="mt-6 px-4 py-2 text-sm font-medium text-[#183a2b] border border-[#d6cfc0] rounded-lg hover:bg-[#f7f5ef] cursor-pointer"
                  >
                    Send Another Note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="space-y-4" noValidate>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#3a403c] mb-1.5">Full Name *</label>
                      <input
                        type="text"
                        value={contactForm.name}
                        onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Jordan Alvarez"
                        className="w-full px-3 py-2 text-sm bg-[#fdfcf9] border border-[#d6cfc0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1f4b38]/25 focus:border-[#1f4b38]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3a403c] mb-1.5">Work Email *</label>
                      <input
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                        placeholder="jordan@company.com"
                        className="w-full px-3 py-2 text-sm bg-[#fdfcf9] border border-[#d6cfc0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1f4b38]/25 focus:border-[#1f4b38]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3a403c] mb-1.5">Company Name</label>
                    <input
                      type="text"
                      value={contactForm.company}
                      onChange={(e) => setContactForm((f) => ({ ...f, company: e.target.value }))}
                      placeholder="Northwood Energy"
                      className="w-full px-3 py-2 text-sm bg-[#fdfcf9] border border-[#d6cfc0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1f4b38]/25 focus:border-[#1f4b38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3a403c] mb-1.5">How can we help?</label>
                    <textarea
                      rows={3}
                      value={contactForm.message}
                      onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                      placeholder="Tell us about your team size and current CRM workflow..."
                      className="w-full px-3 py-2 text-sm bg-[#fdfcf9] border border-[#d6cfc0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1f4b38]/25 focus:border-[#1f4b38]"
                    />
                  </div>
                  {contactError && <p className="text-sm text-[#9e2a2b]">{contactError}</p>}
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-medium text-[#f7f5ef] bg-[#183a2b] hover:bg-[#122c20] rounded-lg transition-colors cursor-pointer"
                  >
                    Submit Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e3ddd0] bg-[#fdfcf9]">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#5f6661]">
          <span className="font-[var(--font-display)] text-base text-[#122c20]">ClientSphere</span>
          <div className="flex items-center gap-6">
            <a href="#capabilities" className="hover:text-[#122c20]">Capabilities</a>
            <a href="#workflow" className="hover:text-[#122c20]">Workflow</a>
            <button type="button" onClick={() => onNavigateAuth('login')} className="hover:text-[#122c20] cursor-pointer">
              Sign In
            </button>
          </div>
          <p className="text-xs">© {new Date().getFullYear()} ClientSphere. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
