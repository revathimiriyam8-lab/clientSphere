import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Download, Eye, Pencil, Plus, Search, Trash2, UserCheck } from 'lucide-react';
import { apiRequest, downloadExport } from '../lib/api.ts';
import { formatCurrency, formatShortDate } from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import {
  inputBaseClass,
  labelBaseClass,
  primaryButtonClass,
  priorityColorClass,
  secondaryButtonClass,
  statusColorClass,
} from '../components/ui/Styles.ts';
import type { Lead, LeadSource, LeadStatus, PriorityLevel } from '../types/crm.ts';

const STATUSES: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Converted', 'Lost'];
const SOURCES: LeadSource[] = ['Website', 'Referral', 'Cold Outreach', 'LinkedIn', 'Conference', 'Partner'];
const PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High'];
const PAGE_SIZE = 7;

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  company: '',
  source: 'Website' as LeadSource,
  status: 'New' as LeadStatus,
  priority: 'Medium' as PriorityLevel,
  estimatedValue: 0,
  notes: '',
};

export function LeadsPage() {
  const { currency } = useAuth();
  const { notify } = useToast();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'estimatedValue'>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [viewing, setViewing] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState<Lead | null>(null);
  const [converting, setConverting] = useState<Lead | null>(null);
  const [createDealOnConvert, setCreateDealOnConvert] = useState(true);
  const [dealTitleOnConvert, setDealTitleOnConvert] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: Lead[] }>('/api/crm/leads');
      setLeads(res.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load leads.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads
      .filter((l) => {
        if (statusFilter !== 'All' && l.status !== statusFilter) return false;
        if (sourceFilter !== 'All' && l.source !== sourceFilter) return false;
        if (!q) return true;
        return (
          l.name.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
        if (sortBy === 'estimatedValue') return (a.estimatedValue - b.estimatedValue) * dir;
        return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
      });
  }, [leads, search, statusFilter, sourceFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const toggleSort = (col: 'createdAt' | 'name' | 'estimatedValue') => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir(col === 'name' ? 'asc' : 'desc');
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditing(lead);
    setForm({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      source: lead.source,
      status: lead.status,
      priority: lead.priority,
      estimatedValue: lead.estimatedValue,
      notes: lead.notes,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.email.trim() || !form.company.trim()) {
      setFormError('Name, email, and company are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError('Please provide a valid email address.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const res = await apiRequest<{ item: Lead }>(`/api/crm/leads/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setLeads((prev) => prev.map((l) => (l.id === editing.id ? res.item : l)));
        notify('Lead updated.');
      } else {
        const res = await apiRequest<{ item: Lead }>('/api/crm/leads', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setLeads((prev) => [res.item, ...prev]);
        notify('Lead created.');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save lead.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await apiRequest(`/api/crm/leads/${deleting.id}`, { method: 'DELETE' });
      setLeads((prev) => prev.filter((l) => l.id !== deleting.id));
      notify('Lead removed.');
      setDeleting(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete lead.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async () => {
    if (!converting) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ lead: Lead }>(`/api/crm/leads/${converting.id}/convert`, {
        method: 'POST',
        body: JSON.stringify({
          createDeal: createDealOnConvert,
          dealTitle: dealTitleOnConvert.trim() || undefined,
        }),
      });
      setLeads((prev) => prev.map((l) => (l.id === converting.id ? res.lead : l)));
      notify(`Converted ${converting.name} into a customer contact.`);
      setConverting(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Conversion failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">Leads</h1>
          <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">
            {filtered.length} matching leads · Convert qualified records directly into customer accounts.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button type="button" onClick={() => downloadExport('leads', 'csv').catch((e) => notify(e.message, 'error'))} className={secondaryButtonClass}>
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button type="button" onClick={openCreate} className={primaryButtonClass}>
            <Plus className="w-4 h-4" /> New Lead
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7a827d]" />
          <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search by lead name, email, or company..." className={`${inputBaseClass} pl-9`} />
        </div>
        <select aria-label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className={`${inputBaseClass} md:w-44`}>
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select aria-label="Filter by source" value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }} className={`${inputBaseClass} md:w-44`}>
          <option value="All">All Sources</option>
          {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl overflow-hidden">
        <div className="overflow-x-auto crm-scroll">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#fdfcf9] dark:bg-[#111c17] border-b border-[#e3ddd0] dark:border-[#24342c] text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">
              <tr>
                <th className="py-3 px-4">
                  <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 cursor-pointer hover:text-[#122c20] dark:hover:text-[#ecebe6]">
                    Lead <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('estimatedValue')} className="inline-flex items-center gap-1 cursor-pointer hover:text-[#122c20] dark:hover:text-[#ecebe6]">
                    Est. Value <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece7dc] dark:divide-[#203028]">
              {loading ? (
                <tr><td colSpan={7} className="py-10 text-center text-[#5f6661]">Loading leads...</td></tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <p className="text-sm text-[#5f6661] dark:text-[#9eb0a5]">No leads match your current filters.</p>
                    <button type="button" onClick={openCreate} className={`${primaryButtonClass} mt-4`}>Create First Lead</button>
                  </td>
                </tr>
              ) : (
                paged.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#f7f5ef]/70 dark:hover:bg-[#192a22] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#1c1f1d] dark:text-[#ecebe6]">{lead.name}</p>
                      <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5]">{lead.email}</p>
                    </td>
                    <td className="py-3 px-4 text-[#3a403c] dark:text-[#c7d3cb]">{lead.company}</td>
                    <td className="py-3 px-4 text-xs text-[#5f6661] dark:text-[#9eb0a5]">{lead.source}</td>
                    <td className="py-3 px-4 text-xs"><span className={statusColorClass(lead.status)}>{lead.status}</span></td>
                    <td className="py-3 px-4 text-xs"><span className={priorityColorClass(lead.priority)}>{lead.priority}</span></td>
                    <td className="py-3 px-4 text-right font-[var(--font-mono)] tabular-nums text-[#1c1f1d] dark:text-[#ecebe6]">
                      {formatCurrency(lead.estimatedValue, currency)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        {lead.status !== 'Converted' && (
                          <button type="button" title="Convert to customer" onClick={() => { setConverting(lead); setCreateDealOnConvert(true); setDealTitleOnConvert(`${lead.company} Expansion`); }} className="p-1.5 rounded-md text-[#1f4b38] dark:text-[#7ed3a8] hover:bg-[#e5eee8] dark:hover:bg-[#1f392c] cursor-pointer">
                            <UserCheck className="w-4 h-4" />
                          </button>
                        )}
                        <button type="button" title="View details" onClick={() => setViewing(lead)} className="p-1.5 rounded-md text-[#5f6661] hover:bg-[#ece7dc] dark:hover:bg-[#22352c] cursor-pointer"><Eye className="w-4 h-4" /></button>
                        <button type="button" title="Edit lead" onClick={() => openEdit(lead)} className="p-1.5 rounded-md text-[#5f6661] hover:bg-[#ece7dc] dark:hover:bg-[#22352c] cursor-pointer"><Pencil className="w-4 h-4" /></button>
                        <button type="button" title="Delete lead" onClick={() => setDeleting(lead)} className="p-1.5 rounded-md text-[#9e2a2b] dark:text-[#f29696] hover:bg-[#fef2f2] dark:hover:bg-[#351c1c] cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[#e3ddd0] dark:border-[#24342c] flex items-center justify-between text-xs text-[#5f6661] dark:text-[#9eb0a5]">
            <span className="font-[var(--font-mono)] tabular-nums">Page {currentPage} of {totalPages}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={currentPage === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1.5 border border-[#d6cfc0] dark:border-[#2e4339] rounded-md disabled:opacity-40 cursor-pointer">Previous</button>
              <button type="button" disabled={currentPage === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1.5 border border-[#d6cfc0] dark:border-[#2e4339] rounded-md disabled:opacity-40 cursor-pointer">Next</button>
            </div>
          </div>
        )}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Lead' : 'Create Lead'} description="Record prospect details and estimated contract value.">
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Full Name *</label><input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputBaseClass} required /></div>
            <div><label className={labelBaseClass}>Company *</label><input type="text" value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))} className={inputBaseClass} required /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Email *</label><input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className={inputBaseClass} required /></div>
            <div><label className={labelBaseClass}>Phone</label><input type="text" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputBaseClass} /></div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div><label className={labelBaseClass}>Source</label><select value={form.source} onChange={(e) => setForm((f) => ({ ...f, source: e.target.value as LeadSource }))} className={inputBaseClass}>{SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div><label className={labelBaseClass}>Status</label><select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as LeadStatus }))} className={inputBaseClass}>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div><label className={labelBaseClass}>Priority</label><select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as PriorityLevel }))} className={inputBaseClass}>{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
          </div>
          <div>
            <label className={labelBaseClass}>Estimated Value ({currency})</label>
            <input type="number" min={0} value={form.estimatedValue} onChange={(e) => setForm((f) => ({ ...f, estimatedValue: Number(e.target.value) }))} className={`${inputBaseClass} font-[var(--font-mono)] tabular-nums`} />
          </div>
          <div>
            <label className={labelBaseClass}>Notes</label>
            <textarea rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputBaseClass} />
          </div>
          {formError && <p className="text-sm text-[#9e2a2b] dark:text-[#f29696]">{formError}</p>}
          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Lead'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.name ?? 'Lead Details'}>
        {viewing && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#ece7dc] dark:border-[#24342c]">
              <div><p className="text-xs text-[#5f6661]">Company</p><p className="mt-0.5 font-medium">{viewing.company}</p></div>
              <div><p className="text-xs text-[#5f6661]">Estimated Value</p><p className="mt-0.5 font-[var(--font-mono)] tabular-nums font-medium">{formatCurrency(viewing.estimatedValue, currency)}</p></div>
              <div><p className="text-xs text-[#5f6661]">Email</p><p className="mt-0.5">{viewing.email}</p></div>
              <div><p className="text-xs text-[#5f6661]">Phone</p><p className="mt-0.5">{viewing.phone || '—'}</p></div>
              <div><p className="text-xs text-[#5f6661]">Status / Priority</p><p className="mt-0.5"><span className={statusColorClass(viewing.status)}>{viewing.status}</span> · <span className={priorityColorClass(viewing.priority)}>{viewing.priority}</span></p></div>
              <div><p className="text-xs text-[#5f6661]">Created</p><p className="mt-0.5 font-[var(--font-mono)] tabular-nums">{formatShortDate(viewing.createdAt)}</p></div>
            </div>
            <div>
              <p className="text-xs text-[#5f6661] mb-1">Notes</p>
              <p className="text-[#3a403c] dark:text-[#c7d3cb] leading-relaxed">{viewing.notes || 'No notes recorded.'}</p>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(converting)} onClose={() => setConverting(null)} title="Convert Lead to Customer" description={converting ? `Creates a linked Contact and Company record for ${converting.name}.` : ''} maxWidthClass="max-w-md">
        {converting && (
          <div className="space-y-4">
            <label className="flex items-start gap-2.5 text-sm cursor-pointer">
              <input type="checkbox" checked={createDealOnConvert} onChange={(e) => setCreateDealOnConvert(e.target.checked)} className="mt-1 accent-[#183a2b]" />
              <span>Also open a pipeline deal worth <span className="font-[var(--font-mono)] tabular-nums font-medium">{formatCurrency(converting.estimatedValue, currency)}</span></span>
            </label>
            {createDealOnConvert && (
              <div><label className={labelBaseClass}>Deal Title</label><input type="text" value={dealTitleOnConvert} onChange={(e) => setDealTitleOnConvert(e.target.value)} className={inputBaseClass} /></div>
            )}
            <div className="pt-2 flex justify-end gap-3">
              <button type="button" onClick={() => setConverting(null)} className={secondaryButtonClass}>Cancel</button>
              <button type="button" disabled={saving} onClick={handleConvert} className={primaryButtonClass}>{saving ? 'Converting...' : 'Convert Lead'}</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Lead" message={`Are you sure you want to delete "${deleting?.name}"? This action cannot be undone.`} busy={saving} />
    </div>
  );
}
