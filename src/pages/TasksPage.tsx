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
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#5f6661] dark:text-[#9eb0a5]">
                            <span className={statusColorClass(task.status)}>{task.status}</span>
                            <span>·</span>
                            <span className={priorityColorClass(task.priority)}>{task.priority}</span>
                            <span>·</span>
                            <span>{task.assignee}</span>
                            {task.relatedName && <><span>·</span><span>{task.relatedName}</span></>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-[var(--font-mono)] tabular-nums ${overdue ? 'text-[#9e2a2b] dark:text-[#f29696] font-medium' : 'text-[#5f6661] dark:text-[#9eb0a5]'}`}>
                          {overdue ? 'Overdue · ' : ''}{formatShortDate(task.dueDate)}
                        </span>
                        <button type="button" onClick={() => openEdit(task)} className="p-1.5 rounded-md text-[#5f6661] hover:bg-[#ece7dc] dark:hover:bg-[#22352c] cursor-pointer"><Pencil className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setDeleting(task)} className="p-1.5 rounded-md text-[#9e2a2b] dark:text-[#f29696] hover:bg-[#fef2f2] dark:hover:bg-[#351c1c] cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6]">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCalMonth((m) => (m.month === 0 ? { year: m.year - 1, month: 11 } : { year: m.year, month: m.month - 1 }))}
                className="p-1.5 rounded-md border border-[#d6cfc0] dark:border-[#2e4339] hover:bg-[#f7f5ef] dark:hover:bg-[#1f3229] cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCalMonth((m) => (m.month === 11 ? { year: m.year + 1, month: 0 } : { year: m.year, month: m.month + 1 }))}
                className="p-1.5 rounded-md border border-[#d6cfc0] dark:border-[#2e4339] hover:bg-[#f7f5ef] dark:hover:bg-[#1f3229] cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-px bg-[#e3ddd0] dark:bg-[#24342c] rounded-lg overflow-hidden border border-[#e3ddd0] dark:border-[#24342c]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="bg-[#fdfcf9] dark:bg-[#111c17] py-2 text-center text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">{d}</div>
            ))}
            {cells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="bg-[#f7f5ef]/60 dark:bg-[#0e1713] min-h-[86px]" />;
              }
              const dateKey = `${calMonth.year}-${String(calMonth.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayTasks = tasks.filter((t) => t.dueDate === dateKey);
              return (
                <div key={dateKey} className="bg-white dark:bg-[#14211b] min-h-[86px] p-1.5 flex flex-col">
                  <button
                    type="button"
                    onClick={() => openCreate(dateKey)}
                    className="self-start text-xs font-[var(--font-mono)] tabular-nums text-[#5f6661] dark:text-[#9eb0a5] hover:text-[#122c20] cursor-pointer px-1"
                    title="Add task on this date"
                  >
                    {day}
                  </button>
                  <div className="mt-1 space-y-1">
                    {dayTasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => openEdit(t)}
                        className={`w-full text-left text-[11px] px-1.5 py-0.5 rounded truncate cursor-pointer ${
                          t.status === 'Completed'
                            ? 'bg-[#ece7dc] dark:bg-[#1f3028] text-[#7a827d] line-through'
                            : isOverdue(t.dueDate)
                              ? 'bg-[#fef2f2] dark:bg-[#3a1f1f] text-[#9e2a2b] dark:text-[#fca5a5]'
                              : 'bg-[#e5eee8] dark:bg-[#1d3a2c] text-[#122c20] dark:text-[#c7e6d6]'
                        }`}
                      >
                        {t.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Task' : 'Create Task'}>
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div><label className={labelBaseClass}>Task Title *</label><input type="text" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={inputBaseClass} required /></div>
          <div><label className={labelBaseClass}>Description</label><textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={inputBaseClass} /></div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div><label className={labelBaseClass}>Priority</label><select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as PriorityLevel }))} className={inputBaseClass}>{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
            <div><label className={labelBaseClass}>Status</label><select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaskStatus }))} className={inputBaseClass}>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div><label className={labelBaseClass}>Due Date *</label><input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className={inputBaseClass} required /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Assignee *</label><input type="text" value={form.assignee} onChange={(e) => setForm((f) => ({ ...f, assignee: e.target.value }))} className={inputBaseClass} required /></div>
            <div>
              <label className={labelBaseClass}>Related Contact (optional)</label>
              <select
                value={form.relatedId}
                onChange={(e) => {
                  const found = contacts.find((c) => c.id === e.target.value);
                  setForm((f) => ({
                    ...f,
                    relatedType: found ? 'contact' : 'none',
                    relatedId: found?.id ?? '',
                    relatedName: found?.name ?? '',
                  }));
                }}
                className={inputBaseClass}
              >
                <option value="">None</option>
                {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          {formError && <p className="text-sm text-[#9e2a2b] dark:text-[#f29696]">{formError}</p>}
          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryButtonClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryButtonClass}>{saving ? 'Saving...' : editing ? 'Save Task' : 'Create Task'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Task" message={`Delete task "${deleting?.title}"?`} busy={saving} />
    </div>
  );
}
