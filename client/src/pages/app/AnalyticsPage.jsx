import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import Spinner from '../../components/ui/Spinner';

const COLORS = ['#6366F1', '#3B82F6', '#A855F7', '#10B981', '#F59E0B', '#EF4444', '#64748B'];

function ChartCard({ title, children, empty }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
      <h2 className="text-base font-semibold text-navy-950 dark:text-white">{title}</h2>
      {empty ? (
        <p className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
          No database records available for this chart yet.
        </p>
      ) : (
        <div className="mt-4 h-72">{children}</div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const { showToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [overview, setOverview] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/projects')
      .then(({ data }) => setProjects(data.projects))
      .catch(() => {});
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = selectedProject ? { project: selectedProject } : {};
      const [ovRes, chRes] = await Promise.all([
        api.get('/analytics/overview', { params }),
        api.get('/analytics/charts', { params }),
      ]);
      setOverview(ovRes.data.overview);
      setCharts(chRes.data.charts);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load analytics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedProject, showToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading || !overview || !charts) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
            Analytics &amp; Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            All metrics are calculated dynamically from MongoDB records.
          </p>
        </div>
        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Accessible Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">
          <div className="text-xs text-slate-500">Resolution Rate</div>
          <div className="mt-1 text-2xl font-bold text-status-success">
            {overview.resolutionRate}%
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">
          <div className="text-xs text-slate-500">Avg Resolution Time</div>
          <div className="mt-1 text-2xl font-bold text-brand-purple">
            {overview.avgResolutionTimeHours}h
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">
          <div className="text-xs text-slate-500">In Progress</div>
          <div className="mt-1 text-2xl font-bold text-brand-indigo">
            {overview.inProgressBugs}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">
          <div className="text-xs text-slate-500">Overdue</div>
          <div className="mt-1 text-2xl font-bold text-status-critical">
            {overview.overdueBugs}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Bug Status Distribution"
          empty={charts.statusDistribution.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={charts.statusDistribution}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={95}
                label
              >
                {charts.statusDistribution.map((entry, idx) => (
                  <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Bugs by Priority" empty={charts.priorityDistribution.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.priorityDistribution}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#6366F1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Bugs by Category" empty={charts.categoryDistribution.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.categoryDistribution} layout="vertical" margin={{ left: 30 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#3B82F6" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Weekly Reported vs Resolved"
          empty={charts.weeklyReportedVsResolved.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.weeklyReportedVsResolved}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="week" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="reported" name="Reported" fill="#6366F1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="resolved" name="Resolved" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly Bug Trends (6 Months)" empty={overview.totalBugs === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={charts.monthlyTrends}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="reported"
                name="Reported"
                stroke="#6366F1"
                fill="#6366F1"
                fillOpacity={0.2}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#10B981"
                fill="#10B981"
                fillOpacity={0.2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Project-wise Bug Statistics"
          empty={charts.projectStats.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.projectStats}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="open" name="Active" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="resolved" name="Resolved" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        title="Developer Workload Distribution"
        empty={charts.developerWorkload.length === 0}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={charts.developerWorkload}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="active" name="Active Assigned" stackId="a" fill="#6366F1" />
            <Bar dataKey="completed" name="Completed" stackId="a" fill="#10B981" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Formula Documentation */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
        <h2 className="text-base font-semibold text-navy-950 dark:text-white">
          Metric Calculation Formulas
        </h2>
        <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
          {Object.entries(overview.formulas || {}).map(([key, formula]) => (
            <div
              key={key}
              className="rounded-xl border border-slate-100 bg-surface-light p-3 dark:border-slate-800 dark:bg-navy-950"
            >
              <dt className="font-mono font-semibold text-brand-indigo">{key}</dt>
              <dd className="mt-1 text-slate-600 dark:text-slate-400">{formula}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
