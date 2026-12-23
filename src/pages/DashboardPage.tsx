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
