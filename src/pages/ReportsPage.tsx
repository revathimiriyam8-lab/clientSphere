import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { apiRequest, downloadExport } from '../lib/api.ts';
import { downloadTextFile, formatCurrency } from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { secondaryButtonClass } from '../components/ui/Styles.ts';
import type { ReportsAnalytics } from '../types/crm.ts';

const PIE_COLORS = ['#183a2b', '#2d6a4f', '#52796f', '#9a6b2f', '#748cab', '#a3b18a'];

export function ReportsPage() {
  const { currency, theme } = useAuth();
  const { notify } = useToast();
  const [data, setData] = useState<ReportsAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest<ReportsAnalytics>('/api/crm/reports/analytics');
        setData(res);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to load analytics.', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const exportReportJson = () => {
    if (!data) return;
    downloadTextFile(
      `clientsphere-analytics-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(data, null, 2),
      'application/json;charset=utf-8',
    );
    notify('Analytics report exported as JSON.');
  };

  const exportReportCsv = () => {
    if (!data) return;
    const rows = [
      'Source,Leads,Converted,Conversion Rate %,Estimated Value',
      ...data.leadBySource.map(
        (r) => `"${r.source}",${r.count},${r.converted},${r.conversionRate},${r.value}`,
      ),
    ];
    downloadTextFile(
      `clientsphere-source-report-${new Date().toISOString().slice(0, 10)}.csv`,
      rows.join('\n') + '\n',
      'text/csv;charset=utf-8',
    );
    notify('Lead source report exported as CSV.');
  };

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-xl bg-[#e9e4d9] dark:bg-[#192821]" />)}
        </div>
        <div className="h-80 rounded-xl bg-[#e9e4d9] dark:bg-[#192821]" />
      </div>
    );
  }

  const gridColor = theme === 'forest-dark' ? '#24362d' : '#e8e2d5';
  const tickColor = theme === 'forest-dark' ? '#9eb0a5' : '#5f6661';
  const tooltipStyle = {
    backgroundColor: theme === 'forest-dark' ? '#14211b' : '#ffffff',
    border: `1px solid ${theme === 'forest-dark' ? '#2a3c33' : '#ddd6c7'}`,
    borderRadius: 8,
    fontSize: 12,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">Reports &amp; Analytics</h1>
          <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">Lead sources, sales performance, customer growth, and deal stage breakdowns.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={exportReportCsv} className={secondaryButtonClass}><Download className="w-4 h-4" /> Export CSV</button>
          <button type="button" onClick={exportReportJson} className={secondaryButtonClass}><Download className="w-4 h-4" /> Export JSON</button>
          <button type="button" onClick={() => downloadExport('full-backup', 'json').catch((e) => notify(e.message, 'error'))} className={secondaryButtonClass}><Download className="w-4 h-4" /> Full Backup</button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl">
          <p className="text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">Revenue Won</p>
          <p className="mt-2 font-[var(--font-mono)] tabular-nums text-2xl font-medium text-[#122c20] dark:text-[#ecebe6]">{formatCurrency(data.summary.totalRevenueWon, currency)}</p>
        </div>
        <div className="p-5 bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl">
          <p className="text-xs font-medium text-[#5f6661] dark:text-[#9eb0a5]">Average Deal Size</p>
