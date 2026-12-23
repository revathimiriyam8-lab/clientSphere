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
