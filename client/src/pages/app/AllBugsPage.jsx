import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bug, Plus, Search } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { PriorityBadge, StatusBadge } from '../../components/bugs/Badges';
import { BUG_CATEGORIES, BUG_PRIORITIES, BUG_STATUSES } from '../../utils/constants';
import Spinner from '../../components/ui/Spinner';

export default function AllBugsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canReport = user?.role === 'admin' || user?.role === 'tester';

  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [project, setProject] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .get('/projects')
      .then(({ data }) => setProjects(data.projects))
      .catch(() => {});
  }, []);

  const fetchBugs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (search.trim()) params.search = search.trim();
      if (project) params.project = project;
      if (status) params.status = status;
      if (priority) params.priority = priority;
      if (category) params.category = category;
      const { data } = await api.get('/bugs', { params });
      setBugs(data.bugs);
      setPagination(data.pagination);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load bugs.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, project, status, priority, category, showToast]);

  useEffect(() => {
    const t = setTimeout(fetchBugs, 200);
    return () => clearTimeout(t);
  }, [fetchBugs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
            All Bugs
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {pagination.total} bug(s) across your accessible projects.
          </p>
        </div>
        {canReport && (
          <Link
            to="/bugs/new"
            className="inline-flex items-center gap-2 self-start rounded-xl bg-brand-indigo px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Report Bug
          </Link>
        )}
      </div>

      {/* Filter Bar */}
      <div className="grid gap-3 md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by BUG-ID, title, or error..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-900 dark:text-white"
          />
        </div>
        <select
          value={project}
          onChange={(e) => {
            setProject(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Statuses</option>
          {BUG_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Priorities</option>
          {BUG_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Categories</option>
          {BUG_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {(search || project || status || priority || category) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setProject('');
              setStatus('');
              setPriority('');
              setCategory('');
              setPage(1);
            }}
            className="text-xs font-medium text-brand-indigo hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900">
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : bugs.length === 0 ? (
          <div className="py-16 text-center">
            <Bug className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              No bugs matched your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <thead className="bg-surface-light text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-navy-950 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Title &amp; Project</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Assignee</th>
                  <th className="px-5 py-3">Reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {bugs.map((bug) => (
                  <tr key={bug._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-brand-indigo">
                      <Link to={`/bugs/${bug._id}`} className="hover:underline">
                        {bug.bugId}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/bugs/${bug._id}`}
                        className="font-semibold text-navy-950 hover:text-brand-indigo dark:text-white"
                      >
                        {bug.title}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {bug.project?.name || '—'} · {bug.category}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <PriorityBadge priority={bug.priority} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={bug.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {bug.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(bug.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-slate-700"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-slate-700"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
