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
