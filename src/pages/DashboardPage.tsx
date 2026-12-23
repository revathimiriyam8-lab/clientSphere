import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { formatCurrency, formatRelativeDate, formatShortDate, isOverdue } from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { DashboardSummary } from '../types/crm.ts';
import type { WorkspaceView } from '../components/layout/WorkspaceShell.tsx';
import { primaryButtonClass, secondaryButtonClass, statusColorClass } from '../components/ui/Styles.ts';

interface DashboardPageProps {
  onNavigate: (view: WorkspaceView) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { currency, theme } = useAuth();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<DashboardSummary>('/api/crm/dashboard/summary');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-28 rounded-xl bg-[#e9e4d9] dark:bg-[#192821]" />
          ))}
        </div>
        <div className="h-80 rounded-xl bg-[#e9e4d9] dark:bg-[#192821]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 bg-white dark:bg-[#14211b] border border-[#ddd6c7] dark:border-[#2a3c33] rounded-xl text-center">
        <p className="text-sm text-[#9e2a2b] dark:text-[#f29696]">{error || 'Dashboard unavailable.'}</p>
        <button type="button" onClick={load} className={`${secondaryButtonClass} mt-4`}>Retry</button>
      </div>
    );
  }

  const m = data.metrics;
  const gridColor = theme === 'forest-dark' ? '#24362d' : '#e8e2d5';
  const tickColor = theme === 'forest-dark' ? '#9eb0a5' : '#5f6661';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">
            Workspace overview
          </h1>
          <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">
            Live rollup across customers, leads, open deals, and upcoming follow-ups.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => onNavigate('pipeline')} className={secondaryButtonClass}>View Pipeline</button>
          <button type="button" onClick={() => onNavigate('leads')} className={primaryButtonClass}>
            <Plus className="w-4 h-4" />
            Add Lead
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('contacts')}
          className="text-left p-5 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl hover:border-[#1f4b38] dark:hover:border-[#498769] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">Total Customers</p>
          <p className="mt-2 font-[var(--font-mono)] tabular-nums text-3xl font-medium text-[#122c20] dark:text-[#ecebe6]">{m.totalCustomers}</p>
          <p className="mt-1.5 text-xs text-[#286148] dark:text-[#7ed3a8]">{m.conversionRate}% lead conversion rate</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('leads')}
          className="text-left p-5 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl hover:border-[#1f4b38] dark:hover:border-[#498769] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">Active Leads</p>
          <p className="mt-2 font-[var(--font-mono)] tabular-nums text-3xl font-medium text-[#122c20] dark:text-[#ecebe6]">{m.totalLeads}</p>
          <p className="mt-1.5 text-xs text-[#5f6661] dark:text-[#9eb0a5]">Tracked across all sources</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pipeline')}
          className="text-left p-5 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl hover:border-[#1f4b38] dark:hover:border-[#498769] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">Active Deals</p>
          <p className="mt-2 font-[var(--font-mono)] tabular-nums text-3xl font-medium text-[#122c20] dark:text-[#ecebe6]">{m.activeDeals}</p>
          <p className="mt-1.5 text-xs font-[var(--font-mono)] tabular-nums text-[#286148] dark:text-[#7ed3a8]">
            {formatCurrency(m.totalPipelineValue, currency, true)} open pipeline
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="text-left p-5 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl hover:border-[#1f4b38] dark:hover:border-[#498769] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">Pending Tasks</p>
          <p className="mt-2 font-[var(--font-mono)] tabular-nums text-3xl font-medium text-[#122c20] dark:text-[#ecebe6]">{m.pendingTasks}</p>
          <p className={`mt-1.5 text-xs ${m.overdueTasks > 0 ? 'text-[#9e2a2b] dark:text-[#f29696] font-medium' : 'text-[#5f6661] dark:text-[#9eb0a5]'}`}>
            {m.overdueTasks > 0 ? `${m.overdueTasks} overdue` : 'All tasks on schedule'}
          </p>
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
