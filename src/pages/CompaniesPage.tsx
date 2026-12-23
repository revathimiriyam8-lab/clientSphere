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
