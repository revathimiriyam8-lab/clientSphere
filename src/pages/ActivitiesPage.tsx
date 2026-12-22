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
    if (form.relatedType === 'deal') return deals.map((d) => ({ id: d.id, name: d.title }));
    return contacts.map((c) => ({ id: c.id, name: c.name }));
  }, [form.relatedType, leads, contacts, companies, deals]);

  const filtered = activities.filter((a) => {
    if (typeFilter !== 'All' && a.type !== typeFilter) return false;
    if (onlyReminders && (!a.followUpDate || a.completedFollowUp)) return false;
    return true;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.subject.trim() || !form.relatedId) {
      setFormError('Subject and related record are required.');
      return;
    }
    const found = relatedOptions.find((o) => o.id === form.relatedId);
    setSaving(true);
    try {
      const res = await apiRequest<{ item: Activity }>('/api/crm/activities', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          relatedName: found?.name ?? '',
          owner: user?.name ?? '',
        }),
      });
      setActivities((prev) => [res.item, ...prev]);
      notify('Activity logged.');
      setFormOpen(false);
      setForm({ type: 'Call', subject: '', description: '', relatedType: 'contact', relatedId: '', followUpDate: '' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not log activity.');
    } finally {
      setSaving(false);
    }
  };

  const toggleFollowUp = async (act: Activity) => {
    try {
      const res = await apiRequest<{ item: Activity }>(`/api/crm/activities/${act.id}/follow-up`, {
        method: 'PATCH',
        body: JSON.stringify({ completedFollowUp: !act.completedFollowUp }),
      });
      setActivities((prev) => prev.map((a) => (a.id === act.id ? res.item : a)));
      notify(res.item.completedFollowUp ? 'Follow-up marked complete.' : 'Follow-up reopened.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await apiRequest(`/api/crm/activities/${deleting.id}`, { method: 'DELETE' });
      setActivities((prev) => prev.filter((a) => a.id !== deleting.id));
      notify('Activity deleted.');
      setDeleting(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
