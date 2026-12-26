import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { FolderKanban, Plus, Search, Users, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import {
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  PROJECT_STATUS_CLASSES,
} from '../../utils/constants';
import Spinner from '../../components/ui/Spinner';

export default function ProjectsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [projects, setProjects] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      description: '',
      category: 'Web App',
      status: 'Active',
      repositoryUrl: '',
      dueDate: '',
      memberIds: [],
    },
  });

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/projects', { params });
      setProjects(data.projects);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load projects.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    const t = setTimeout(fetchProjects, 200);
    return () => clearTimeout(t);
  }, [fetchProjects]);

  useEffect(() => {
    if (isAdmin && showCreate && candidates.length === 0) {
      api
        .get('/users/project-candidates')
        .then(({ data }) => setCandidates(data.users.filter((u) => u._id !== user._id)))
        .catch(() => {});
    }
  }, [isAdmin, showCreate, candidates.length, user?._id]);

  const onCreate = async (values) => {
    try {
      const payload = {
        ...values,
        memberIds: Array.isArray(values.memberIds)
          ? values.memberIds
          : values.memberIds
          ? [values.memberIds]
          : [],
      };
      const { data } = await api.post('/projects', payload);
      setProjects((prev) => [data.project, ...prev]);
      showToast('Project created successfully.', 'success');
      reset();
      setShowCreate(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create project.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
            Projects
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isAdmin
              ? 'Create and manage all software projects.'
              : 'Projects you are assigned to as a team member.'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-brand-indigo px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-indigo focus:ring-2 focus:ring-brand-indigo/20 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Project Cards */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-navy-900">
          <FolderKanban className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-navy-950 dark:text-white">
            No projects found
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin
              ? 'Create your first project to start tracking bugs.'
              : 'Ask an administrator to add you to a project.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <Link
              key={p._id}
              to={`/projects/${p._id}`}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand-indigo/50 dark:border-slate-800 dark:bg-navy-900"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-lg bg-brand-indigo/10 px-2.5 py-1 text-xs font-semibold text-brand-indigo">
                  {p.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    PROJECT_STATUS_CLASSES[p.status] || ''
                  }`}
                >
                  {p.status}
                </span>
              </div>

              <h2 className="mt-4 text-lg font-bold text-navy-950 group-hover:text-brand-indigo dark:text-white">
                {p.name}
              </h2>
              <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
                {p.description}
              </p>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Progress</span>
                  <span>
                    {p.resolvedBugs}/{p.totalBugs} resolved ({p.progress}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-status-success transition-all"
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {p.members?.length || 0} members
                </span>
                <span>{p.openBugs || 0} open</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-navy-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="text-lg font-bold text-navy-950 dark:text-white">Create Project</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onCreate)} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Project name
                </label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  {...register('name', { required: 'Project name is required', minLength: 2 })}
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-status-critical">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Description
                </label>
                <textarea
                  rows={3}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  {...register('description', {
                    required: 'Description is required',
                    minLength: 4,
                  })}
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-status-critical">{errors.description.message}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Category
                  </label>
                  <select
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                    {...register('category')}
                  >
                    {PROJECT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Status
                  </label>
                  <select
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                    {...register('status')}
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    GitHub Repository URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://github.com/org/repo"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                    {...register('repositoryUrl')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Expected completion
                  </label>
                  <input
                    type="date"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                    {...register('dueDate')}
                  />
                </div>
              </div>

              {candidates.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Add team members (optional)
                  </label>
                  <div className="mt-1.5 max-h-36 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
                    {candidates.map((c) => (
                      <label
                        key={c._id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <input type="checkbox" value={c._id} {...register('memberIds')} />
                        <span className="font-medium text-navy-950 dark:text-white">{c.name}</span>
                        <span className="text-xs text-slate-500">({c.role})</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-indigo px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {isSubmitting && (
                    <Spinner size="sm" className="border-white border-t-transparent" />
                  )}
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
