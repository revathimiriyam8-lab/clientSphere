import React, { useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { apiRequest, downloadExport } from '../lib/api.ts';
import { formatCurrency, safeHref } from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { inputBaseClass, labelBaseClass, primaryButtonClass, secondaryButtonClass } from '../components/ui/Styles.ts';
import type { Company, Contact } from '../types/crm.ts';

const EMPTY_FORM = {
  name: '',
  industry: '',
  size: '50–200',
  location: '',
  website: '',
  primaryContact: '',
  annualRevenue: 0,
  notes: '',
};

export function CompaniesPage() {
  const { currency } = useAuth();
  const { notify } = useToast();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState<Company | null>(null);
  const [deleting, setDeleting] = useState<Company | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [cmpRes, cntRes] = await Promise.all([
        apiRequest<{ items: Company[] }>('/api/crm/companies'),
        apiRequest<{ items: Contact[] }>('/api/crm/contacts'),
      ]);
      setCompanies(cmpRes.items);
      setContacts(cntRes.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load companies.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    });
  }, [companies, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (company: Company) => {
    setEditing(company);
    setForm({
      name: company.name,
      industry: company.industry,
      size: company.size,
      location: company.location,
      website: company.website,
      primaryContact: company.primaryContact,
      annualRevenue: company.annualRevenue,
      notes: company.notes,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.industry.trim()) {
      setFormError('Company name and industry are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const res = await apiRequest<{ item: Company }>(`/api/crm/companies/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setCompanies((prev) => prev.map((c) => (c.id === editing.id ? res.item : c)));
        notify('Company updated.');
      } else {
        const res = await apiRequest<{ item: Company }>('/api/crm/companies', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setCompanies((prev) => [res.item, ...prev]);
        notify('Company added.');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save company.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await apiRequest(`/api/crm/companies/${deleting.id}`, { method: 'DELETE' });
      setCompanies((prev) => prev.filter((c) => c.id !== deleting.id));
      notify('Company deleted.');
      setDeleting(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete company.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">Companies</h1>
          <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">{filtered.length} organization profiles with associated contacts.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => downloadExport('companies', 'csv').catch((e) => notify(e.message, 'error'))} className={secondaryButtonClass}>
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button type="button" onClick={openCreate} className={primaryButtonClass}>
            <Plus className="w-4 h-4" /> New Company
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7a827d]" />
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company, industry, or location..." className={`${inputBaseClass} pl-9`} />
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => <div key={i} className="h-44 rounded-xl bg-[#e9e4d9] dark:bg-[#192821]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl text-center">
          <p className="text-sm text-[#5f6661] dark:text-[#9eb0a5]">No companies match your search.</p>
          <button type="button" onClick={openCreate} className={`${primaryButtonClass} mt-4`}>Add First Company</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((company) => {
            const linkedContacts = contacts.filter((c) => c.companyId === company.id);
            const url = safeHref(company.website);
            return (
              <div key={company.id} className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button type="button" onClick={() => setViewing(company)} className="text-left text-base font-semibold text-[#122c20] dark:text-[#ecebe6] hover:underline truncate block max-w-full cursor-pointer">
                        {company.name}
                      </button>
                      <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5] mt-0.5">{company.industry} · {company.size} employees</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" title="Edit company" onClick={() => openEdit(company)} className="p-1.5 rounded-md text-[#5f6661] hover:bg-[#ece7dc] dark:hover:bg-[#22352c] cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" title="Delete company" onClick={() => setDeleting(company)} className="p-1.5 rounded-md text-[#9e2a2b] dark:text-[#f29696] hover:bg-[#fef2f2] dark:hover:bg-[#351c1c] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-[#3a403c] dark:text-[#c7d3cb] line-clamp-2">{company.notes || 'No account summary recorded yet.'}</p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#ece7dc] dark:border-[#24342c] flex items-center justify-between text-xs text-[#5f6661] dark:text-[#9eb0a5]">
                  <span className="inline-flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> {linkedContacts.length} contact{linkedContacts.length === 1 ? '' : 's'}</span>
                  <span className="font-[var(--font-mono)] tabular-nums text-[#1c1f1d] dark:text-[#ecebe6]">{formatCurrency(company.annualRevenue, currency, true)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-[#5f6661] dark:text-[#9eb0a5]">
                  <span className="truncate">{company.location || 'Location unset'}</span>
                  {url && (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#286148] dark:text-[#7ed3a8] hover:underline shrink-0">
                      Website <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Company' : 'Create Company'}>
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Company Name *</label><input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputBaseClass} required /></div>
            <div><label className={labelBaseClass}>Industry *</label><input type="text" value={form.industry} onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))} className={inputBaseClass} required /></div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div><label className={labelBaseClass}>Size</label><input type="text" value={form.size} onChange={(e) => setForm((f) => ({ ...f, size: e.target.value }))} placeholder="50–200" className={inputBaseClass} /></div>
            <div className="sm:col-span-2"><label className={labelBaseClass}>Location</label><input type="text" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="Seattle, WA" className={inputBaseClass} /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Website</label><input type="text" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} placeholder="https://company.com" className={inputBaseClass} /></div>
            <div><label className={labelBaseClass}>Primary Contact</label><input type="text" value={form.primaryContact} onChange={(e) => setForm((f) => ({ ...f, primaryContact: e.target.value }))} className={inputBaseClass} /></div>
          </div>
          <div><label className={labelBaseClass}>Annual Revenue ({currency})</label><input type="number" min={0} value={form.annualRevenue} onChange={(e) => setForm((f) => ({ ...f, annualRevenue: Number(e.target.value) }))} className={`${inputBaseClass} font-[var(--font-mono)] tabular-nums`} /></div>
          <div><label className={labelBaseClass}>Notes</label><textarea rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputBaseClass} /></div>
          {formError && <p className="text-sm text-[#9e2a2b] dark:text-[#f29696]">{formError}</p>}
          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Company'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.name ?? 'Company Profile'} maxWidthClass="max-w-xl">
        {viewing && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#ece7dc] dark:border-[#24342c]">
              <div><p className="text-xs text-[#5f6661]">Industry</p><p className="mt-0.5 font-medium">{viewing.industry}</p></div>
              <div><p className="text-xs text-[#5f6661]">Annual Revenue</p><p className="mt-0.5 font-[var(--font-mono)] tabular-nums">{formatCurrency(viewing.annualRevenue, currency)}</p></div>
              <div><p className="text-xs text-[#5f6661]">Location</p><p className="mt-0.5">{viewing.location || '—'}</p></div>
              <div><p className="text-xs text-[#5f6661]">Primary Contact</p><p className="mt-0.5">{viewing.primaryContact || '—'}</p></div>
            </div>
            <div><p className="text-xs text-[#5f6661] mb-1">Account Notes</p><p className="text-[#3a403c] dark:text-[#c7d3cb]">{viewing.notes || 'No notes recorded.'}</p></div>
            <div>
              <h3 className="text-sm font-semibold text-[#122c20] dark:text-[#ecebe6] mb-2">Associated Contacts</h3>
              <ul className="divide-y divide-[#ece7dc] dark:divide-[#24342c]">
                {contacts.filter((c) => c.companyId === viewing.id).map((c) => (
                  <li key={c.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-[#1c1f1d] dark:text-[#ecebe6]">{c.name}</p>
                      <p className="text-xs text-[#5f6661]">{c.jobTitle || 'Contact'} · {c.email}</p>
                    </div>
                  </li>
                ))}
                {contacts.filter((c) => c.companyId === viewing.id).length === 0 && (
                  <li className="py-2 text-xs text-[#5f6661]">No contacts linked to this company yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Company" message={`Delete "${deleting?.name}"? Associated contacts will remain in your directory.`} busy={saving} />
    </div>
  );
}
