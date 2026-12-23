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
    } finally {
      setSaving(false);
    }
  };

  const toggleComplete = async (task: TaskItem) => {
    const nextStatus: TaskStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      const res = await apiRequest<{ item: TaskItem }>(`/api/crm/tasks/${task.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? res.item : t)));
      notify(nextStatus === 'Completed' ? 'Task completed.' : 'Task reopened.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await apiRequest(`/api/crm/tasks/${deleting.id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t.id !== deleting.id));
      notify('Task deleted.');
      setDeleting(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Calendar math
  const firstDay = new Date(calMonth.year, calMonth.month, 1).getDay();
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
  const monthLabel = new Date(calMonth.year, calMonth.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const cells: Array<number | null> = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">Tasks</h1>
          <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">
            {tasks.filter((t) => t.status !== 'Completed').length} open tasks
            {overdueCount > 0 && (
              <>
                {' · '}<span className="text-[#9e2a2b] dark:text-[#f29696] font-medium">{overdueCount} overdue</span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[#ece7dc] dark:bg-[#192922] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'list' ? 'bg-white dark:bg-[#243d32] text-[#122c20] dark:text-[#f7f5ef]' : 'text-[#5f6661] dark:text-[#9eb0a5]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'calendar' ? 'bg-white dark:bg-[#243d32] text-[#122c20] dark:text-[#f7f5ef]' : 'text-[#5f6661] dark:text-[#9eb0a5]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Calendar
            </button>
          </div>
          <button type="button" onClick={() => openCreate()} className={primaryButtonClass}>
            <Plus className="w-4 h-4" /> New Task
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <>
          <div className="flex items-center gap-1 p-1 bg-[#ece7dc] dark:bg-[#192922] rounded-lg w-fit">
            {(['All', ...STATUSES] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  statusFilter === s ? 'bg-white dark:bg-[#243d32] text-[#122c20] dark:text-[#f7f5ef]' : 'text-[#5f6661] dark:text-[#9eb0a5]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-sm text-[#5f6661]">Loading tasks...</div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm text-[#5f6661] dark:text-[#9eb0a5]">No tasks in this view.</p>
                <button type="button" onClick={() => openCreate()} className={`${primaryButtonClass} mt-4`}>Create First Task</button>
              </div>
            ) : (
              <ul className="divide-y divide-[#ece7dc] dark:divide-[#24342c]">
                {filtered.map((task) => {
                  const done = task.status === 'Completed';
                  const overdue = isOverdue(task.dueDate, done);
                  return (
                    <li key={task.id} className="p-4 sm:px-5 flex items-start justify-between gap-4 hover:bg-[#fdfcf9] dark:hover:bg-[#182720]">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => toggleComplete(task)}
                          aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                          className="mt-0.5 text-[#1f4b38] dark:text-[#7ed3a8] shrink-0 cursor-pointer"
                        >
                          {done ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5 opacity-55 hover:opacity-100" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-medium ${done ? 'line-through text-[#7a827d]' : 'text-[#1c1f1d] dark:text-[#ecebe6]'}`}>
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5] mt-0.5">{task.description}</p>
                          )}
