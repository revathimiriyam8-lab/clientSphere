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
        <div className="lg:col-span-8 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6]">Monthly Closed Revenue vs. Pipeline Created</h2>
              <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5] mt-0.5">
                Won revenue total: <span className="font-[var(--font-mono)] tabular-nums text-[#122c20] dark:text-[#ecebe6]">{formatCurrency(m.wonRevenue, currency)}</span>
              </p>
            </div>
            <button type="button" onClick={() => onNavigate('reports')} className="inline-flex items-center gap-1 text-xs font-medium text-[#183a2b] dark:text-[#7ed3a8] hover:underline cursor-pointer">
              Full Reports <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlySales} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCurrency(Number(v), currency, true)} />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value), currency)}
                  contentStyle={{
                    backgroundColor: theme === 'forest-dark' ? '#14211b' : '#ffffff',
                    border: `1px solid ${theme === 'forest-dark' ? '#2a3c33' : '#ddd6c7'}`,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="won" name="Won Revenue" fill="#1f4b38" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pipeline" name="Pipeline Created" fill="#b7c6bc" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6] mb-1">Sales Pipeline Overview</h2>
          <p className="text-xs text-[#5f6661] dark:text-[#9eb0a5] mb-5">
            Weighted forecast: <span className="font-[var(--font-mono)] tabular-nums text-[#122c20] dark:text-[#ecebe6]">{formatCurrency(m.weightedPipelineValue, currency)}</span>
          </p>
          <div className="space-y-3.5">
            {data.pipelineByStage.map((row) => {
              const maxVal = Math.max(...data.pipelineByStage.map((s) => s.value), 1);
              const pct = Math.max((row.value / maxVal) * 100, row.count > 0 ? 6 : 0);
              return (
                <div key={row.stage}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className={statusColorClass(row.stage)}>
                      {row.stage} <span className="text-[#7a827d] dark:text-[#7f9187] font-normal">({row.count})</span>
                    </span>
                    <span className="font-[var(--font-mono)] tabular-nums text-[#1c1f1d] dark:text-[#d8e0db]">
                      {formatCurrency(row.value, currency, true)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#ece7dc] dark:bg-[#1d2e26] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.stage === 'Lost' ? 'bg-[#a62c2b]' : row.stage === 'Won' ? 'bg-[#1c5e3f]' : 'bg-[#286148]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6]">Recent Activities</h2>
            <button type="button" onClick={() => onNavigate('activities')} className="text-xs font-medium text-[#183a2b] dark:text-[#7ed3a8] hover:underline cursor-pointer">View All</button>
          </div>
          {data.recentActivities.length === 0 ? (
            <p className="text-sm text-[#5f6661] dark:text-[#9eb0a5] py-6">No recent interactions recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[#ece7dc] dark:divide-[#24342c]">
              {data.recentActivities.map((act) => (
                <li key={act.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5f6661] dark:text-[#9eb0a5]">
                    <span className="font-medium text-[#286148] dark:text-[#7ed3a8]">{act.type} · {act.relatedName}</span>
                    <span className="font-[var(--font-mono)] tabular-nums shrink-0">{formatRelativeDate(act.occurredAt)}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#1c1f1d] dark:text-[#ecebe6] truncate">{act.subject}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6]">Upcoming Follow-Ups</h2>
            <button type="button" onClick={() => onNavigate('tasks')} className="text-xs font-medium text-[#183a2b] dark:text-[#7ed3a8] hover:underline cursor-pointer">Tasks</button>
          </div>
          {data.upcomingFollowUps.length === 0 && data.upcomingTasks.length === 0 ? (
            <p className="text-sm text-[#5f6661] dark:text-[#9eb0a5] py-6">You are caught up on follow-ups.</p>
          ) : (
            <ul className="divide-y divide-[#ece7dc] dark:divide-[#24342c]">
              {data.upcomingTasks.slice(0, 3).map((tsk) => (
                <li key={tsk.id} className="py-3 first:pt-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={isOverdue(tsk.dueDate) ? 'text-[#9e2a2b] dark:text-[#f29696] font-medium' : 'text-[#5f6661] dark:text-[#9eb0a5]'}>
                      Task · {isOverdue(tsk.dueDate) ? 'Overdue' : 'Due'}
                    </span>
                    <span className="font-[var(--font-mono)] tabular-nums text-[#5f6661] dark:text-[#9eb0a5]">{formatShortDate(tsk.dueDate)}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#1c1f1d] dark:text-[#ecebe6] truncate">{tsk.title}</p>
                </li>
              ))}
              {data.upcomingFollowUps.slice(0, 2).map((fu) => (
                <li key={fu.id} className="py-3 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5f6661] dark:text-[#9eb0a5]">
                    <span>Follow-Up · {fu.relatedName}</span>
                    <span className="font-[var(--font-mono)] tabular-nums">{formatShortDate(fu.followUpDate)}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#1c1f1d] dark:text-[#ecebe6] truncate">{fu.subject}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6] mb-4">Lead Funnel</h2>
          <ul className="space-y-3">
            {data.leadStatusBreakdown.map((item) => (
              <li key={item.status} className="flex items-center justify-between text-sm">
                <span className={statusColorClass(item.status)}>{item.status}</span>
                <span className="font-[var(--font-mono)] tabular-nums text-[#1c1f1d] dark:text-[#ecebe6]">{item.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
