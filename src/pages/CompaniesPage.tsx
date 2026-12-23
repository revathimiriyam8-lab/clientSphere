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
