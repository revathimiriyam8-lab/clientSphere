import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, ChevronLeft, ChevronRight, Circle, List, Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { formatShortDate, isOverdue } from '../lib/format.ts';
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
import type { Contact, PriorityLevel, TaskItem, TaskStatus } from '../types/crm.ts';

const STATUSES: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];
const PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High'];

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'Medium' as PriorityLevel,
  status: 'Pending' as TaskStatus,
  dueDate: new Date().toISOString().slice(0, 10),
  assignee: '',
  relatedType: 'none' as 'lead' | 'contact' | 'deal' | 'company' | 'none',
  relatedId: '',
  relatedName: '',
};

export function TasksPage() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<TaskItem | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [tRes, cRes] = await Promise.all([
        apiRequest<{ items: TaskItem[] }>('/api/crm/tasks'),
        apiRequest<{ items: Contact[] }>('/api/crm/contacts'),
      ]);
      setTasks(tRes.items);
      setContacts(cRes.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load tasks.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () => tasks.filter((t) => statusFilter === 'All' || t.status === statusFilter),
    [tasks, statusFilter],
  );

  const overdueCount = tasks.filter((t) => t.status !== 'Completed' && isOverdue(t.dueDate)).length;

  const openCreate = (presetDate?: string) => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      assignee: user?.name ?? '',
      dueDate: presetDate || new Date().toISOString().slice(0, 10),
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (task: TaskItem) => {
    setEditing(task);
    setForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate,
      assignee: task.assignee,
      relatedType: task.relatedType ?? 'none',
      relatedId: task.relatedId ?? '',
      relatedName: task.relatedName ?? '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim() || !form.assignee.trim() || !form.dueDate) {
      setFormError('Title, assignee, and due date are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const res = await apiRequest<{ item: TaskItem }>(`/api/crm/tasks/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setTasks((prev) => prev.map((t) => (t.id === editing.id ? res.item : t)));
        notify('Task updated.');
      } else {
        const res = await apiRequest<{ item: TaskItem }>('/api/crm/tasks', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setTasks((prev) => [res.item, ...prev]);
        notify('Task created.');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save task.');
