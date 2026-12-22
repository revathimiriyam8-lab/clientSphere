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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">Activities</h1>
          <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">Communication timeline for calls, meetings, emails, and follow-up reminders.</p>
        </div>
        <button type="button" onClick={() => setFormOpen(true)} className={primaryButtonClass}>
          <Plus className="w-4 h-4" /> Log Activity
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#ece7dc] dark:bg-[#192922] rounded-lg">
          {(['All', ...TYPES] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                typeFilter === t ? 'bg-white dark:bg-[#243d32] text-[#122c20] dark:text-[#f7f5ef]' : 'text-[#5f6661] dark:text-[#9eb0a5]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#3a403c] dark:text-[#c7d3cb] cursor-pointer">
          <input type="checkbox" checked={onlyReminders} onChange={(e) => setOnlyReminders(e.target.checked)} className="accent-[#183a2b]" />
          Open follow-up reminders only
        </label>
      </div>

      <div className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#5f6661]">Loading timeline...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-[#5f6661] dark:text-[#9eb0a5]">No communication entries match your filters.</p>
            <button type="button" onClick={() => setFormOpen(true)} className={`${primaryButtonClass} mt-4`}>Log First Activity</button>
          </div>
        ) : (
          <ul className="divide-y divide-[#ece7dc] dark:divide-[#24342c]">
            {filtered.map((act) => {
              const overdue = isOverdue(act.followUpDate, act.completedFollowUp);
              return (
                <li key={act.id} className="p-5 hover:bg-[#fdfcf9] dark:hover:bg-[#182720] transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5f6661] dark:text-[#9eb0a5]">
                      <span className="font-medium text-[#1f4b38] dark:text-[#7ed3a8]">{act.type}</span>
                      <span>·</span>
                      <span className="capitalize">{act.relatedType}: {act.relatedName}</span>
                      <span>·</span>
                      <span>{act.owner}</span>
                      <span>·</span>
                      <span className="font-[var(--font-mono)] tabular-nums">{formatShortDate(act.occurredAt)}</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-[#1c1f1d] dark:text-[#ecebe6]">{act.subject}</h3>
                    {act.description && (
                      <p className="mt-1 text-sm text-[#4a514c] dark:text-[#b8c7be] leading-relaxed">{act.description}</p>
                    )}
                    {act.followUpDate && (
                      <p className={`mt-2 text-xs font-[var(--font-mono)] tabular-nums ${
                        act.completedFollowUp
                          ? 'text-[#1c5e3f] dark:text-[#6fd1a2]'
                          : overdue
                            ? 'text-[#9e2a2b] dark:text-[#f29696] font-medium'
                            : 'text-[#8c5a18] dark:text-[#e5b567]'
                      }`}>
                        Follow-up {act.completedFollowUp ? 'completed' : overdue ? 'overdue' : 'due'}: {formatShortDate(act.followUpDate)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {act.followUpDate && (
                      <button
                        type="button"
                        onClick={() => toggleFollowUp(act)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[#d6cfc0] dark:border-[#2e4339] rounded-md text-[#183a2b] dark:text-[#9cd9ba] hover:bg-[#f7f5ef] dark:hover:bg-[#1f3229] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {act.completedFollowUp ? 'Reopen' : 'Done'}
                      </button>
                    )}
                    <button type="button" title="Delete activity" onClick={() => setDeleting(act)} className="p-1.5 rounded-md text-[#9e2a2b] dark:text-[#f29696] hover:bg-[#fef2f2] dark:hover:bg-[#351c1c] cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Log Activity">
        <form onSubmit={handleCreate} className="space-y-4" noValidate>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelBaseClass}>Activity Type</label>
              <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as ActivityType }))} className={inputBaseClass}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelBaseClass}>Related Record Type</label>
              <select value={form.relatedType} onChange={(e) => setForm((f) => ({ ...f, relatedType: e.target.value as 'lead' | 'contact' | 'deal' | 'company', relatedId: '' }))} className={inputBaseClass}>
                <option value="contact">Contact</option>
                <option value="lead">Lead</option>
                <option value="company">Company</option>
                <option value="deal">Deal</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelBaseClass}>Select {form.relatedType} *</label>
            <select value={form.relatedId} onChange={(e) => setForm((f) => ({ ...f, relatedId: e.target.value }))} className={inputBaseClass} required>
              <option value="">Choose record...</option>
              {relatedOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div><label className={labelBaseClass}>Subject *</label><input type="text" value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} placeholder="Quarterly renewal pricing call" className={inputBaseClass} required /></div>
          <div><label className={labelBaseClass}>Summary / Notes</label><textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={inputBaseClass} /></div>
          <div><label className={labelBaseClass}>Follow-Up Reminder Date (optional)</label><input type="date" value={form.followUpDate} onChange={(e) => setForm((f) => ({ ...f, followUpDate: e.target.value }))} className={inputBaseClass} /></div>
          {formError && <p className="text-sm text-[#9e2a2b] dark:text-[#f29696]">{formError}</p>}
          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? 'Saving...' : 'Log Activity'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Activity" message="Remove this communication record from the timeline?" busy={saving} />
    </div>
  );
}
