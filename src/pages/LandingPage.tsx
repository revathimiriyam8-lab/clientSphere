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

