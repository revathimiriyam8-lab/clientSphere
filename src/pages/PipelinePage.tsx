import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { formatCurrency, formatShortDate } from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { inputBaseClass, labelBaseClass, primaryButtonClass, secondaryButtonClass, statusColorClass } from '../components/ui/Styles.ts';
import type { Company, Contact, Deal, DealStage } from '../types/crm.ts';

const STAGES: DealStage[] = ['Discovery', 'Qualification', 'Proposal', 'Negotiation', 'Won', 'Lost'];

const EMPTY_FORM = {
  title: '',
  companyId: '',
  companyName: '',
  contactId: '',
  contactName: '',
  stage: 'Discovery' as DealStage,
  value: 25000,
  probability: 20,
  expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  owner: '',
  notes: '',
};

export function PipelinePage() {
  const { currency, user } = useAuth();
  const { notify } = useToast();

  const [deals, setDeals] = useState<Deal[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragDealId, setDragDealId] = useState<string | null>(null);
  const [dropStage, setDropStage] = useState<DealStage | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'won' | 'lost'>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Deal | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, cmpRes, cntRes] = await Promise.all([
        apiRequest<{ items: Deal[] }>('/api/crm/deals'),
        apiRequest<{ items: Company[] }>('/api/crm/companies'),
        apiRequest<{ items: Contact[] }>('/api/crm/contacts'),
      ]);
      setDeals(dRes.items);
      setCompanies(cmpRes.items);
      setContacts(cntRes.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load pipeline.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visibleStages = STAGES.filter((s) => {
    if (filterMode === 'active') return s !== 'Won' && s !== 'Lost';
    if (filterMode === 'won') return s === 'Won';
    if (filterMode === 'lost') return s === 'Lost';
    return true;
  });

  const moveDealStage = async (dealId: string, nextStage: DealStage) => {
    const deal = deals.find((d) => d.id === dealId);
    if (!deal || deal.stage === nextStage) return;
    try {
      const res = await apiRequest<{ item: Deal }>(`/api/crm/deals/${dealId}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: nextStage }),
      });
      setDeals((prev) => prev.map((d) => (d.id === dealId ? res.item : d)));
      notify(`Moved "${deal.title}" to ${nextStage}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to move deal.', 'error');
    }
  };

  const openCreate = (stage: DealStage = 'Discovery') => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, stage, owner: user?.name ?? '' });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (deal: Deal) => {
    setEditing(deal);
    setForm({
      title: deal.title,
      companyId: deal.companyId,
      companyName: deal.companyName,
      contactId: deal.contactId,
      contactName: deal.contactName,
      stage: deal.stage,
      value: deal.value,
      probability: deal.probability,
      expectedCloseDate: deal.expectedCloseDate,
      owner: deal.owner,
      notes: deal.notes,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim()) {
      setFormError('Deal title is required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const res = await apiRequest<{ item: Deal }>(`/api/crm/deals/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setDeals((prev) => prev.map((d) => (d.id === editing.id ? res.item : d)));
        notify('Deal updated.');
      } else {
        const res = await apiRequest<{ item: Deal }>('/api/crm/deals', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setDeals((prev) => [res.item, ...prev]);
        notify('Deal created.');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save deal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await apiRequest(`/api/crm/deals/${deleting.id}`, { method: 'DELETE' });
      setDeals((prev) => prev.filter((d) => d.id !== deleting.id));
      notify('Deal deleted.');
      setDeleting(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete deal.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const activeValue = deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost').reduce((s, d) => s + d.value, 0);
  const wonValue = deals.filter((d) => d.stage === 'Won').reduce((s, d) => s + d.value, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">Sales Pipeline</h1>
          <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">
            Open: <span className="font-[var(--font-mono)] tabular-nums text-[#122c20] dark:text-[#ecebe6]">{formatCurrency(activeValue, currency)}</span>
            {' · '}Won: <span className="font-[var(--font-mono)] tabular-nums text-[#1c5e3f] dark:text-[#6fd1a2]">{formatCurrency(wonValue, currency)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#ece7dc] dark:bg-[#192922] rounded-lg">
            {(['all', 'active', 'won', 'lost'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterMode(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                  filterMode === mode
                    ? 'bg-white dark:bg-[#243d32] text-[#122c20] dark:text-[#f7f5ef] shadow-xs'
                    : 'text-[#5f6661] dark:text-[#9eb0a5] hover:text-[#122c20]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => openCreate('Discovery')} className={primaryButtonClass}>
            <Plus className="w-4 h-4" /> New Deal
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-96 rounded-xl bg-[#e9e4d9] dark:bg-[#192821] animate-pulse" />
      ) : (
        <div className="overflow-x-auto crm-scroll pb-4">
          <div className="flex gap-4 min-w-max items-start">
            {visibleStages.map((stage) => {
              const stageDeals = deals.filter((d) => d.stage === stage);
              const stageSum = stageDeals.reduce((sum, d) => sum + d.value, 0);
              const isOver = dropStage === stage;

              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropStage(stage);
                  }}
                  onDragLeave={() => setDropStage((cur) => (cur === stage ? null : cur))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropStage(null);
                    const id = e.dataTransfer.getData('text/plain') || dragDealId;
                    if (id) moveDealStage(id, stage);
                    setDragDealId(null);
                  }}
                  className={`w-[272px] rounded-xl border transition-colors p-3 flex flex-col gap-3 min-h-[380px] ${
                    isOver
                      ? 'bg-[#e8f0eb] dark:bg-[#1c3228] border-[#1f4b38] dark:border-[#5da985]'
                      : 'bg-[#fdfcf9] dark:bg-[#111c17] border-[#e3ddd0] dark:border-[#24342c]'
                  }`}
                >
                  <div className="flex items-center justify-between px-1">
                    <div>
                      <h2 className={`text-sm ${statusColorClass(stage)}`}>
                        {stage} <span className="text-[#7a827d] font-normal font-[var(--font-mono)]">({stageDeals.length})</span>
                      </h2>
                      <p className="text-xs font-[var(--font-mono)] tabular-nums text-[#5f6661] dark:text-[#9eb0a5] mt-0.5">
                        {formatCurrency(stageSum, currency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      title={`Add deal to ${stage}`}
                      onClick={() => openCreate(stage)}
                      className="p-1.5 rounded-md text-[#5f6661] hover:bg-[#ece7dc] dark:hover:bg-[#1e3028] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {stageDeals.length === 0 ? (
                      <div className="border border-dashed border-[#d6cfc0] dark:border-[#2c4036] rounded-lg p-4 text-center text-xs text-[#7a827d]">
                        Drop a deal here
                      </div>
                    ) : (
                      stageDeals.map((deal) => (
                        <article
                          key={deal.id}
                          draggable
                          onDragStart={(e) => {
                            setDragDealId(deal.id);
                            e.dataTransfer.setData('text/plain', deal.id);
                          }}
                          onDragEnd={() => {
                            setDragDealId(null);
                            setDropStage(null);
                          }}
                          className="bg-white dark:bg-[#16251e] border border-[#e3ddd0] dark:border-[#283c32] rounded-lg p-3.5 cursor-grab active:cursor-grabbing hover:border-[#1f4b38] dark:hover:border-[#498769] transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-medium text-[#1c1f1d] dark:text-[#ecebe6] leading-snug">
                              {deal.title}
                            </h3>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button type="button" onClick={() => openEdit(deal)} title="Edit deal" className="p-1 rounded text-[#5f6661] hover:bg-[#ece7dc] dark:hover:bg-[#22352c] cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                              <button type="button" onClick={() => setDeleting(deal)} title="Delete deal" className="p-1 rounded text-[#9e2a2b] dark:text-[#f29696] hover:bg-[#fef2f2] dark:hover:bg-[#351c1c] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                          <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5] mt-1 truncate">
                            {deal.companyName || 'Unassigned company'} {deal.contactName ? `· ${deal.contactName}` : ''}
                          </p>
                          <div className="mt-3 flex items-baseline justify-between text-xs">
                            <span className="font-[var(--font-mono)] tabular-nums font-medium text-[#122c20] dark:text-[#ecebe6]">
                              {formatCurrency(deal.value, currency)}
                            </span>
                            <span className="font-[var(--font-mono)] tabular-nums text-[#5f6661] dark:text-[#9eb0a5]">
                              {deal.probability}% prob
                            </span>
                          </div>
                          <div className="mt-2.5 pt-2.5 border-t border-[#ece7dc] dark:border-[#24342c] flex items-center justify-between gap-2 text-[11px] text-[#5f6661] dark:text-[#9eb0a5]">
                            <span className="truncate">{deal.owner}</span>
                            <span className="font-[var(--font-mono)] tabular-nums shrink-0">{formatShortDate(deal.expectedCloseDate)}</span>
                          </div>
                          <div className="mt-2">
                            <select
                              aria-label={`Change stage for ${deal.title}`}
                              value={deal.stage}
                              onChange={(e) => moveDealStage(deal.id, e.target.value as DealStage)}
                              className="w-full text-[11px] px-2 py-1 bg-[#f7f5ef] dark:bg-[#111c17] border border-[#ddd6c7] dark:border-[#2a3c33] rounded text-[#3a403c] dark:text-[#c7d3cb]"
                            >
                              {STAGES.map((s) => <option key={s} value={s}>Stage: {s}</option>)}
                            </select>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Deal' : 'Create Deal'}>
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div><label className={labelBaseClass}>Deal Title *</label><input type="text" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={inputBaseClass} required /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelBaseClass}>Company</label>
              <select value={form.companyId} onChange={(e) => {
                const c = companies.find((item) => item.id === e.target.value);
                setForm((f) => ({ ...f, companyId: e.target.value, companyName: c?.name ?? '' }));
              }} className={inputBaseClass}>
                <option value="">Select company...</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelBaseClass}>Primary Contact</label>
              <select value={form.contactId} onChange={(e) => {
                const c = contacts.find((item) => item.id === e.target.value);
                setForm((f) => ({ ...f, contactId: e.target.value, contactName: c?.name ?? '' }));
              }} className={inputBaseClass}>
                <option value="">Select contact...</option>
                {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className={labelBaseClass}>Stage</label>
              <select value={form.stage} onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value as DealStage }))} className={inputBaseClass}>
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelBaseClass}>Value ({currency})</label>
              <input type="number" min={0} value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: Number(e.target.value) }))} className={`${inputBaseClass} font-[var(--font-mono)] tabular-nums`} />
            </div>
            <div>
              <label className={labelBaseClass}>Probability (%)</label>
              <input type="number" min={0} max={100} value={form.probability} onChange={(e) => setForm((f) => ({ ...f, probability: Number(e.target.value) }))} className={`${inputBaseClass} font-[var(--font-mono)] tabular-nums`} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Expected Close Date *</label><input type="date" value={form.expectedCloseDate} onChange={(e) => setForm((f) => ({ ...f, expectedCloseDate: e.target.value }))} className={inputBaseClass} required /></div>
            <div><label className={labelBaseClass}>Deal Owner</label><input type="text" value={form.owner} onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))} className={inputBaseClass} /></div>
          </div>
          <div><label className={labelBaseClass}>Notes</label><textarea rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputBaseClass} /></div>
          {formError && <p className="text-sm text-[#9e2a2b] dark:text-[#f29696]">{formError}</p>}
          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? 'Saving...' : editing ? 'Save Deal' : 'Create Deal'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Deal" message={`Remove "${deleting?.title}" from the pipeline?`} busy={saving} />
    </div>
  );
}
