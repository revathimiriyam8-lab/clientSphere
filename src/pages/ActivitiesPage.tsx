import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { formatShortDate, isOverdue } from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { inputBaseClass, labelBaseClass, primaryButtonClass, secondaryButtonClass } from '../components/ui/Styles.ts';
import type { Activity, ActivityType, Company, Contact, Deal, Lead } from '../types/crm.ts';

const TYPES: ActivityType[] = ['Call', 'Meeting', 'Email', 'Note'];

export function ActivitiesPage() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [activities, setActivities] = useState<Activity[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [onlyReminders, setOnlyReminders] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'Call' as ActivityType,
    subject: '',
    description: '',
    relatedType: 'contact' as 'lead' | 'contact' | 'deal' | 'company',
    relatedId: '',
    followUpDate: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Activity | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, lRes, cRes, cmpRes, dRes] = await Promise.all([
        apiRequest<{ items: Activity[] }>('/api/crm/activities'),
        apiRequest<{ items: Lead[] }>('/api/crm/leads'),
        apiRequest<{ items: Contact[] }>('/api/crm/contacts'),
        apiRequest<{ items: Company[] }>('/api/crm/companies'),
        apiRequest<{ items: Deal[] }>('/api/crm/deals'),
      ]);
      setActivities(aRes.items);
      setLeads(lRes.items);
      setContacts(cRes.items);
      setCompanies(cmpRes.items);
      setDeals(dRes.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load activities.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const relatedOptions = useMemo(() => {
    if (form.relatedType === 'lead') return leads.map((l) => ({ id: l.id, name: l.name }));
    if (form.relatedType === 'company') return companies.map((c) => ({ id: c.id, name: c.name }));
