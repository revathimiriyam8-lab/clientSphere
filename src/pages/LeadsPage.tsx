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
