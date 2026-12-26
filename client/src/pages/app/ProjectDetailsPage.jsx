import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { PriorityBadge, StatusBadge } from '../../components/bugs/Badges';
import { PROJECT_STATUS_CLASSES, ROLE_SHORT_LABELS } from '../../utils/constants';
import Spinner from '../../components/ui/Spinner';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [project, setProject] = useState(null);
  const [bugs, setBugs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, bugsRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get('/bugs', { params: { project: id, limit: 50 } }),
      ]);
      setProject(projRes.data.project);
      setBugs(bugsRes.data.bugs);
      if (isAdmin) {
        const candRes = await api.get('/users/project-candidates');
        setCandidates(candRes.data.users);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load project.', 'error');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, navigate, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddMember = async () => {
    if (!selectedUserId) return;
    try {
      const { data } = await api.post(`/projects/${id}/members`, {
        userId: selectedUserId,
      });
      setProject(data.project);
      setSelectedUserId('');
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add member.', 'error');
    }
  };

  const handleRemoveMember = async (memberUserId) => {
    try {
      const { data } = await api.delete(`/projects/${id}/members/${memberUserId}`);
      setProject(data.project);
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove member.', 'error');
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm(`Delete project "${project.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/projects/${id}`);
      showToast('Project deleted.', 'success');
      navigate('/projects');
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot delete project.', 'error');
    }
  };

  if (loading || !project) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const memberIds = new Set(project.members.map((m) => m.user?._id));
  const availableToAdd = candidates.filter((c) => !memberIds.has(c._id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-indigo dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {(isAdmin || user?.role === 'tester') && (
            <Link
              to={`/bugs/new?project=${project._id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-indigo px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              Report Bug
            </Link>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={handleDeleteProject}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-sm font-medium text-status-critical hover:bg-red-50 dark:border-red-900/60 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Header card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-brand-indigo/10 px-2.5 py-0.5 text-xs font-semibold text-brand-indigo">
                {project.category}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  PROJECT_STATUS_CLASSES[project.status] || ''
                }`}
              >
                {project.status}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-navy-950 dark:text-white">
              {project.name}
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{project.description}</p>
            {project.repositoryUrl && (
              <a
                href={project.repositoryUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
              >
                Repository <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="rounded-xl bg-surface-light px-4 py-3 dark:bg-navy-950">
              <div className="text-xl font-bold text-navy-950 dark:text-white">
                {project.totalBugs}
              </div>
              <div className="text-[11px] text-slate-500">Total Bugs</div>
            </div>
            <div className="rounded-xl bg-surface-light px-4 py-3 dark:bg-navy-950">
              <div className="text-xl font-bold text-status-success">{project.resolvedBugs}</div>
              <div className="text-[11px] text-slate-500">Resolved</div>
            </div>
            <div className="rounded-xl bg-surface-light px-4 py-3 dark:bg-navy-950">
              <div className="text-xl font-bold text-brand-indigo">{project.progress}%</div>
              <div className="text-[11px] text-slate-500">Progress</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Project Bugs */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900 lg:col-span-2">
          <h2 className="text-base font-semibold text-navy-950 dark:text-white">
            Project Bugs ({bugs.length})
          </h2>
          {bugs.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No bugs reported for this project yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {bugs.map((bug) => (
                <Link
                  key={bug._id}
                  to={`/bugs/${bug._id}`}
                  className="flex flex-col justify-between gap-2 py-3.5 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brand-indigo">
                        {bug.bugId}
                      </span>
                      <span className="truncate text-sm font-semibold text-navy-950 dark:text-white">
                        {bug.title}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {bug.category} · Reported by {bug.reporter?.name || 'Unknown'}
                    </div>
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

        {/* Team Members */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
          <h2 className="text-base font-semibold text-navy-950 dark:text-white">
            Team Members ({project.members.length})
          </h2>

          {isAdmin && availableToAdd.length > 0 && (
            <div className="mt-4 flex gap-2">
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              >
                <option value="">Select user...</option>
                {availableToAdd.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({ROLE_SHORT_LABELS[u.role] || u.role})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddMember}
                disabled={!selectedUserId}
                className="inline-flex items-center gap-1 rounded-xl bg-brand-indigo px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          )}

          <ul className="mt-4 space-y-2.5">
            {project.members.map((m) => {
              const u = m.user;
              if (!u) return null;
              const isOwner = project.owner?._id === u._id;
              return (
                <li
                  key={u._id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-surface-light px-3 py-2.5 dark:border-slate-800 dark:bg-navy-950"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-navy-950 dark:text-white">
                      {u.name}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {isOwner ? 'Project Owner' : m.projectRole} · {u.email}
                    </div>
                  </div>
                  {isAdmin && !isOwner && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(u._id)}
                      aria-label={`Remove ${u.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-status-critical dark:hover:bg-red-950/40"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
