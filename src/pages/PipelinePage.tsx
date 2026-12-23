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
