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

