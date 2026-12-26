import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bug,
  CheckCircle2,
  Clock,
  FolderKanban,
  Kanban,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { PriorityBadge, StatusBadge } from '../../components/bugs/Badges';
import Spinner from '../../components/ui/Spinner';

const PIE_COLORS = ['#6366F1', '#3B82F6', '#A855F7', '#10B981', '#F59E0B', '#EF4444', '#64748B'];

function KpiCard({ label, value, icon: Icon, accent = 'text-brand-indigo', hint }) {
  return (
    <div
      title={hint || undefined}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-navy-900"
    >
      <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
        <span>{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <div className="mt-2 text-2xl font-bold text-navy-950 dark:text-white">{value}</div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [charts, setCharts] = useState(null);
  const [recentBugs, setRecentBugs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/analytics/overview'),
      api.get('/analytics/charts'),
      api.get('/bugs', { params: { limit: 6, sort: '-createdAt' } }),
    ])
      .then(([ovRes, chRes, bugRes]) => {
        if (!active) return;
        setOverview(ovRes.data.overview);
        setCharts(chRes.data.charts);
        setRecentBugs(bugRes.data.bugs || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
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
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live metrics computed directly from your MongoDB records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/kanban"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
          >
            <Kanban className="h-4 w-4 text-brand-indigo" />
            Kanban Board
          </Link>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-indigo px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <BarChart3 className="h-4 w-4" />
            Full Analytics
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Projects"
          value={overview?.totalProjects ?? 0}
          icon={FolderKanban}
          hint={overview?.formulas?.totalProjects}
        />
        <KpiCard
          label="Total Bugs"
          value={overview?.totalBugs ?? 0}
          icon={Bug}
          accent="text-brand-blue"
          hint={overview?.formulas?.totalBugs}
        />
        <KpiCard
          label="Open / Reopened"
          value={overview?.openBugs ?? 0}
          icon={AlertTriangle}
          accent="text-status-warning"
          hint={overview?.formulas?.openBugs}
        />
        <KpiCard
          label="Resolved & Closed"
          value={overview?.resolvedBugs ?? 0}
          icon={CheckCircle2}
          accent="text-status-success"
          hint={overview?.formulas?.resolvedBugs}
        />
        <KpiCard
          label="Critical Priority"
          value={overview?.criticalBugs ?? 0}
          icon={AlertTriangle}
          accent="text-status-critical"
          hint={overview?.formulas?.criticalBugs}
        />
        <KpiCard
          label="Overdue Bugs"
          value={overview?.overdueBugs ?? 0}
          icon={Clock}
          accent="text-status-critical"
          hint={overview?.formulas?.overdueBugs}
        />
        <KpiCard
          label="Resolution Rate"
          value={`${overview?.resolutionRate ?? 0}%`}
          icon={TrendingUp}
          accent="text-status-success"
          hint={overview?.formulas?.resolutionRate}
        />
        <KpiCard
          label="Avg Resolution Time"
          value={`${overview?.avgResolutionTimeHours ?? 0}h`}
          icon={Clock}
          accent="text-brand-purple"
          hint={overview?.formulas?.avgResolutionTimeHours}
        />
      </div>

      {/* Charts Preview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
          <h2 className="text-base font-semibold text-navy-950 dark:text-white">
            Bugs by Status
          </h2>
          {charts?.statusDistribution?.length > 0 ? (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.statusDistribution}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {charts.statusDistribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">No bug data yet.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
          <h2 className="text-base font-semibold text-navy-950 dark:text-white">
            Bugs by Priority
          </h2>
          {charts?.priorityDistribution?.length > 0 ? (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.priorityDistribution}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366F1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">No bug data yet.</p>
          )}
        </div>
      </div>

      {/* Recent Bugs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-navy-950 dark:text-white">Recent Bugs</h2>
          <Link to="/bugs" className="text-xs font-semibold text-brand-indigo hover:underline">
            View all
          </Link>
        </div>
        {recentBugs.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No bugs reported yet. Create a project and report your first bug to populate analytics.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {recentBugs.map((bug) => (
              <Link
                key={bug._id}
                to={`/bugs/${bug._id}`}
                className="flex flex-col justify-between gap-2 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs font-semibold text-brand-indigo">
                    {bug.bugId}
                  </span>{' '}
                  <span className="text-sm font-medium text-navy-950 dark:text-white">
                    {bug.title}
                  </span>
                  <div className="text-xs text-slate-500">{bug.project?.name || '—'}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <PriorityBadge priority={bug.priority} />
                  <StatusBadge status={bug.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
