import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest, downloadExport } from '../lib/api.ts';
import { formatShortDate } from '../lib/format.ts';
import { useToast } from '../components/ui/Toast.tsx';
import { Avatar } from '../components/ui/Avatar.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { inputBaseClass, labelBaseClass, primaryButtonClass, secondaryButtonClass } from '../components/ui/Styles.ts';
import type { Activity, Company, Contact } from '../types/crm.ts';

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  companyId: '',
  companyName: '',
  jobTitle: '',
  address: '',
  tagsText: '',
  notes: '',
};

export function ContactsPage() {
  const { notify } = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, cmpRes, actRes] = await Promise.all([
        apiRequest<{ items: Contact[] }>('/api/crm/contacts'),
        apiRequest<{ items: Company[] }>('/api/crm/companies'),
        apiRequest<{ items: Activity[] }>('/api/crm/activities'),
      ]);
      setContacts(cRes.items);
      setCompanies(cmpRes.items);
      setActivities(actRes.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load contacts.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (companyFilter !== 'All' && c.companyId !== companyFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [contacts, search, companyFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (contact: Contact) => {
    setEditing(contact);
    setForm({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      companyId: contact.companyId,
      companyName: contact.companyName,
      jobTitle: contact.jobTitle,
      address: contact.address,
      tagsText: contact.tags.join(', '),
      notes: contact.notes,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.email.trim()) {
      setFormError('Name and email are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      companyId: form.companyId,
      companyName: form.companyName.trim(),
      jobTitle: form.jobTitle.trim(),
      address: form.address.trim(),
      tags: form.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      notes: form.notes.trim(),
    };
    setSaving(true);
    try {
      if (editing) {
        const res = await apiRequest<{ item: Contact }>(`/api/crm/contacts/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setContacts((prev) => prev.map((c) => (c.id === editing.id ? res.item : c)));
        notify('Contact updated.');
      } else {
        const res = await apiRequest<{ item: Contact }>('/api/crm/contacts', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setContacts((prev) => [res.item, ...prev]);
        notify('Contact added.');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save contact.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await apiRequest(`/api/crm/contacts/${deleting.id}`, { method: 'DELETE' });
      setContacts((prev) => prev.filter((c) => c.id !== deleting.id));
      notify('Contact deleted.');
      setDeleting(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete contact.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const viewingHistory = viewing
    ? activities.filter((a) => a.relatedType === 'contact' && a.relatedId === viewing.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">Contacts</h1>
          <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">{filtered.length} customer contacts across linked companies.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => downloadExport('contacts', 'csv').catch((e) => notify(e.message, 'error'))} className={secondaryButtonClass}>
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button type="button" onClick={openCreate} className={primaryButtonClass}>
            <Plus className="w-4 h-4" /> New Contact
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7a827d]" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, company, or tag..." className={`${inputBaseClass} pl-9`} />
        </div>
        <select aria-label="Filter by company" value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)} className={`${inputBaseClass} md:w-56`}>
          <option value="All">All Companies</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl overflow-hidden">
        <div className="overflow-x-auto crm-scroll">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#fdfcf9] dark:bg-[#111c17] border-b border-[#e3ddd0] dark:border-[#24342c] text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">
              <tr>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Company &amp; Role</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Tags</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece7dc] dark:divide-[#203028]">
              {loading ? (
                <tr><td colSpan={5} className="py-10 text-center text-[#5f6661]">Loading contacts...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <p className="text-sm text-[#5f6661] dark:text-[#9eb0a5]">No contacts found.</p>
                    <button type="button" onClick={openCreate} className={`${primaryButtonClass} mt-4`}>Add First Contact</button>
                  </td>
                </tr>
              ) : (
                filtered.map((contact) => (
                  <tr key={contact.id} className="hover:bg-[#f7f5ef]/70 dark:hover:bg-[#192a22] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={contact.name} src={contact.avatarUrl} sizeClass="w-8 h-8 text-xs" />
                        <div className="min-w-0">
                          <p className="font-medium text-[#1c1f1d] dark:text-[#ecebe6] truncate">{contact.name}</p>
                          <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5] truncate">{contact.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[#1c1f1d] dark:text-[#ecebe6]">{contact.companyName || '—'}</p>
                      <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5]">{contact.jobTitle || 'Contact'}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-[var(--font-mono)] tabular-nums text-[#3a403c] dark:text-[#c7d3cb]">{contact.phone || '—'}</td>
                    <td className="py-3 px-4 text-xs text-[#5f6661] dark:text-[#9eb0a5]">{contact.tags.length > 0 ? contact.tags.join(' · ') : '—'}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" title="View profile" onClick={() => setViewing(contact)} className="p-1.5 rounded-md text-[#5f6661] hover:bg-[#ece7dc] dark:hover:bg-[#22352c] cursor-pointer"><Eye className="w-4 h-4" /></button>
                        <button type="button" title="Edit contact" onClick={() => openEdit(contact)} className="p-1.5 rounded-md text-[#5f6661] hover:bg-[#ece7dc] dark:hover:bg-[#22352c] cursor-pointer"><Pencil className="w-4 h-4" /></button>
                        <button type="button" title="Delete contact" onClick={() => setDeleting(contact)} className="p-1.5 rounded-md text-[#9e2a2b] dark:text-[#f29696] hover:bg-[#fef2f2] dark:hover:bg-[#351c1c] cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Contact' : 'Create Contact'}>
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Full Name *</label><input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputBaseClass} required /></div>
            <div><label className={labelBaseClass}>Job Title</label><input type="text" value={form.jobTitle} onChange={(e) => setForm((f) => ({ ...f, jobTitle: e.target.value }))} className={inputBaseClass} /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Email *</label><input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className={inputBaseClass} required /></div>
            <div><label className={labelBaseClass}>Phone</label><input type="text" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputBaseClass} /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelBaseClass}>Linked Company</label>
              <select
                value={form.companyId}
                onChange={(e) => {
                  const found = companies.find((c) => c.id === e.target.value);
                  setForm((f) => ({ ...f, companyId: e.target.value, companyName: found?.name ?? f.companyName }));
                }}
                className={inputBaseClass}
              >
                <option value="">Select company...</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className={labelBaseClass}>Tags (comma-separated)</label><input type="text" value={form.tagsText} onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))} placeholder="Executive Sponsor, Renewal" className={inputBaseClass} /></div>
          </div>
          <div><label className={labelBaseClass}>Address</label><input type="text" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className={inputBaseClass} /></div>
          <div><label className={labelBaseClass}>Notes</label><textarea rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputBaseClass} /></div>
          {formError && <p className="text-sm text-[#9e2a2b] dark:text-[#f29696]">{formError}</p>}
          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Contact'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.name ?? 'Contact Profile'} maxWidthClass="max-w-2xl">
        {viewing && (
          <div className="space-y-6 text-sm">
            <div className="flex items-center gap-4 pb-5 border-b border-[#ece7dc] dark:border-[#24342c]">
              <Avatar name={viewing.name} src={viewing.avatarUrl} sizeClass="w-14 h-14 text-base" />
              <div>
                <p className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6]">{viewing.name}</p>
                <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5]">{viewing.jobTitle} · {viewing.companyName || 'Independent'}</p>
                <p className="mt-1 text-xs text-[#3a403c] dark:text-[#c7d3cb]">{viewing.email} {viewing.phone ? `· ${viewing.phone}` : ''}</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><p className="text-xs text-[#5f6661]">Address</p><p className="mt-0.5">{viewing.address || '—'}</p></div>
              <div><p className="text-xs text-[#5f6661]">Tags</p><p className="mt-0.5">{viewing.tags.length > 0 ? viewing.tags.join(' · ') : '—'}</p></div>
            </div>
            <div><p className="text-xs text-[#5f6661] mb-1">Notes</p><p className="text-[#3a403c] dark:text-[#c7d3cb]">{viewing.notes || 'No notes yet.'}</p></div>
            <div>
              <h3 className="text-sm font-semibold text-[#122c20] dark:text-[#ecebe6] mb-3">Interaction History</h3>
              {viewingHistory.length === 0 ? (
                <p className="text-xs text-[#5f6661]">No logged calls, meetings, or emails linked to this contact yet.</p>
              ) : (
                <ul className="divide-y divide-[#ece7dc] dark:divide-[#24342c]">
                  {viewingHistory.map((act) => (
                    <li key={act.id} className="py-2.5">
                      <div className="flex justify-between text-xs text-[#5f6661]">
                        <span className="font-medium text-[#286148] dark:text-[#7ed3a8]">{act.type}</span>
                        <span className="font-[var(--font-mono)] tabular-nums">{formatShortDate(act.occurredAt)}</span>
                      </div>
                      <p className="mt-0.5 font-medium text-[#1c1f1d] dark:text-[#ecebe6]">{act.subject}</p>
                      <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5] mt-0.5">{act.description}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Contact" message={`Remove "${deleting?.name}" from your contacts directory?`} busy={saving} />
    </div>
  );
}
