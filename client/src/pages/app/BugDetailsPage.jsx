import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Edit3, GitCommitHorizontal, Trash2, Upload, UserCheck } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { PriorityBadge, SeverityBadge, StatusBadge } from '../../components/bugs/Badges';
import AuthImage from '../../components/bugs/AuthImage';
import CommentsSection from '../../components/bugs/CommentsSection';
import Spinner from '../../components/ui/Spinner';

const ACTION_LABELS = {
  bug_created: 'reported this bug',
  status_changed: 'changed status',
  assigned: 'updated assignment',
  priority_changed: 'changed priority',
  severity_changed: 'changed severity',
  bug_updated: 'updated bug details',
  comment_added: 'added a comment',
  attachment_added: 'uploaded a screenshot',
  attachment_removed: 'removed a screenshot',
  ai_analyzed: 'ran AI Bug Analyzer',
  marked_duplicate: 'marked as duplicate',
};

export default function BugDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [bug, setBug] = useState(null);
  const [allowedTransitions, setAllowedTransitions] = useState([]);
  const [activities, setActivities] = useState([]);
  const [projectMembers, setProjectMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Assignment & Status controls
  const [assigneeId, setAssigneeId] = useState('');
  const [targetStatus, setTargetStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [resolutionDraft, setResolutionDraft] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const loadBug = useCallback(async () => {
    setLoading(true);
    try {
      const [bugRes, actRes] = await Promise.all([
        api.get(`/bugs/${id}`),
        api.get(`/bugs/${id}/activity`),
      ]);
      const loaded = bugRes.data.bug;
      setBug(loaded);
      setAllowedTransitions(bugRes.data.allowedTransitions || []);
      setAssigneeId(loaded.assignedTo?._id || '');
      setResolutionDraft(loaded.resolutionDetails || '');
      setActivities(actRes.data.activities || []);

      if (user?.role === 'admin' && loaded.project?._id) {
        const projRes = await api.get(`/projects/${loaded.project._id}`);
        const devs = (projRes.data.project.members || [])
          .map((m) => m.user)
          .filter((u) => u && (u.role === 'developer' || u.role === 'admin'));
        setProjectMembers(devs);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load bug.', 'error');
      navigate('/bugs');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showToast, user?.role]);

  useEffect(() => {
    loadBug();
  }, [loadBug]);

  if (loading || !bug) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const isAdmin = user?.role === 'admin';
  const isReporter = bug.reporter?._id === user?._id;
  const isAssignedDev = bug.assignedTo?._id === user?._id;
  const canEdit =
    isAdmin || (isReporter && ['Open', 'Reopened'].includes(bug.status)) || isAssignedDev;
  const canUpload = isAdmin || isReporter || isAssignedDev;

  const handleAssign = async () => {
    setBusyAction(true);
    try {
      const { data } = await api.patch(`/bugs/${bug._id}/assign`, {
        assignedTo: assigneeId || null,
      });
      setBug(data.bug);
      setAllowedTransitions(data.allowedTransitions || []);
      const actRes = await api.get(`/bugs/${bug._id}/activity`);
      setActivities(actRes.data.activities || []);
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Assignment failed.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleStatusChange = async (e) => {
    e.preventDefault();
    if (!targetStatus) return;
    setBusyAction(true);
    try {
      const payload = {
        status: targetStatus,
        note: statusNote.trim(),
      };
      if (targetStatus === 'Under Testing' && resolutionDraft.trim()) {
        payload.resolutionDetails = resolutionDraft.trim();
      }
      if (targetStatus === 'Assigned' && !bug.assignedTo && assigneeId) {
        payload.assignedTo = assigneeId;
      }
      const { data } = await api.patch(`/bugs/${bug._id}/status`, payload);
      setBug(data.bug);
      setAllowedTransitions(data.allowedTransitions || []);
      setTargetStatus('');
      setStatusNote('');
      setResolutionDraft(data.bug.resolutionDetails || '');
      const actRes = await api.get(`/bugs/${bug._id}/activity`);
      setActivities(actRes.data.activities || []);
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Status update failed.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('screenshot', file);
      const { data } = await api.post(`/bugs/${bug._id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBug(data.bug);
      const actRes = await api.get(`/bugs/${bug._id}/activity`);
      setActivities(actRes.data.activities || []);
      showToast('Screenshot uploaded.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteAttachment = async (filename) => {
    if (!window.confirm('Remove this screenshot?')) return;
    try {
      await api.delete(`/bugs/${bug._id}/attachments/${encodeURIComponent(filename)}`);
      setBug((prev) => ({
        ...prev,
        attachments: prev.attachments.filter((a) => a.filename !== filename),
      }));
      const actRes = await api.get(`/bugs/${bug._id}/activity`);
      setActivities(actRes.data.activities || []);
      showToast('Screenshot removed.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove screenshot.', 'error');
    }
  };

  const handleDeleteBug = async () => {
    if (!window.confirm(`Permanently delete ${bug.bugId}?`)) return;
    try {
      await api.delete(`/bugs/${bug._id}`);
      showToast(`Deleted ${bug.bugId}.`, 'success');
      navigate('/bugs');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete bug.', 'error');
    }
  };

  const needsNote = ['Reopened', 'Rejected'].includes(targetStatus);
  const needsResolution = targetStatus === 'Under Testing' && user?.role === 'developer';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/bugs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-indigo dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Bugs
        </Link>
        <div className="flex items-center gap-2">
          {canEdit && (
            <Link
              to={`/bugs/${bug._id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
            >
              <Edit3 className="h-4 w-4" />
              Edit
            </Link>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={handleDeleteBug}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-sm font-medium text-status-critical hover:bg-red-50 dark:border-red-900/60"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-brand-indigo">{bug.bugId}</span>
              <StatusBadge status={bug.status} />
              <PriorityBadge priority={bug.priority} />
              <SeverityBadge severity={bug.severity} />
            </div>
            <h1 className="mt-3 text-2xl font-bold text-navy-950 dark:text-white">{bug.title}</h1>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {bug.description}
            </p>
          </div>

          {(bug.stepsToReproduce || bug.expectedBehavior || bug.actualBehavior) && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
              {bug.stepsToReproduce && (
                <div>
                  <h2 className="text-sm font-semibold text-navy-950 dark:text-white">
                    Steps to Reproduce
                  </h2>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                    {bug.stepsToReproduce}
                  </p>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {bug.expectedBehavior && (
                  <div className="rounded-xl bg-emerald-500/5 p-4">
                    <h3 className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                      Expected Behavior
                    </h3>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                      {bug.expectedBehavior}
                    </p>
                  </div>
                )}
                {bug.actualBehavior && (
                  <div className="rounded-xl bg-red-500/5 p-4">
                    <h3 className="text-xs font-semibold uppercase text-red-700 dark:text-red-400">
                      Actual Behavior
                    </h3>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                      {bug.actualBehavior}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {(bug.errorMessage || bug.codeSnippet) && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
              {bug.errorMessage && (
                <div>
                  <h2 className="text-sm font-semibold text-navy-950 dark:text-white">
                    Error Message / Stack Trace
                  </h2>
                  <pre className="mt-2 overflow-x-auto rounded-xl bg-navy-950 p-4 text-xs text-red-300">
                    {bug.errorMessage}
                  </pre>
                </div>
              )}
              {bug.codeSnippet && (
                <div>
                  <h2 className="text-sm font-semibold text-navy-950 dark:text-white">
                    Relevant Code Snippet
                  </h2>
                  <pre className="mt-2 overflow-x-auto rounded-xl bg-navy-950 p-4 text-xs text-slate-200">
                    {bug.codeSnippet}
                  </pre>
                </div>
              )}
            </div>
          )}

          {bug.resolutionDetails && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <h2 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Resolution Details
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-emerald-800 dark:text-emerald-100">
                {bug.resolutionDetails}
              </p>
            </div>
          )}

          {/* Screenshots */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-950 dark:text-white">
                Screenshots ({bug.attachments?.length || 0})
              </h2>
              {canUpload && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                  <Upload className="h-3.5 w-3.5 text-brand-indigo" />
                  {uploading ? 'Uploading...' : 'Add Screenshot'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="sr-only"
                    disabled={uploading}
                    onChange={handleUpload}
                  />
                </label>
              )}
            </div>

            {bug.attachments?.length > 0 ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {bug.attachments.map((att) => (
                  <div
                    key={att.filename}
                    className="rounded-xl border border-slate-200 p-2 dark:border-slate-700"
                  >
                    <AuthImage bugId={bug._id} filename={att.filename} alt={att.originalName} />
                    <div className="mt-2 flex items-center justify-between px-1 text-xs text-slate-500">
                      <span className="truncate">{att.originalName}</span>
                      {(isAdmin || att.uploadedBy === user?._id) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(att.filename)}
                          className="ml-2 text-status-critical hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                No screenshots attached yet.
              </p>
            )}
          </div>

          {/* Comments & Technical Notes */}
          <CommentsSection
            bugId={bug._id}
            onActivityChange={async () => {
              const actRes = await api.get(`/bugs/${bug._id}/activity`);
              setActivities(actRes.data.activities || []);
            }}
          />

          {/* Activity Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-950 dark:text-white">
              <Clock className="h-4 w-4 text-brand-indigo" />
              Activity History ({activities.length})
            </h2>
            {activities.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No activity recorded yet.</p>
            ) : (
              <ol className="mt-4 space-y-3 border-l-2 border-slate-100 pl-4 dark:border-slate-800">
                {activities.map((item) => (
                  <li key={item._id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-indigo dark:border-navy-900" />
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-navy-950 dark:text-white">
                        {item.user?.name || 'System'}
                      </span>
                      <span>{ACTION_LABELS[item.action] || item.action}</span>
                      {item.previousValue && item.newValue && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                          {String(item.previousValue)} → {String(item.newValue)}
                        </span>
                      )}
                      {!item.previousValue && item.newValue && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                          {String(item.newValue)}
                        </span>
                      )}
                    </div>
                    {item.note && (
                      <p className="mt-1 text-slate-600 dark:text-slate-400">“{item.note}”</p>
                    )}
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {new Date(item.createdAt).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Metadata & Workflow Sidebar */}
        <aside className="space-y-4">
          {/* Workflow Status Transition */}
          {allowedTransitions.length > 0 && (
            <form
              onSubmit={handleStatusChange}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900"
            >
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <GitCommitHorizontal className="h-3.5 w-3.5 text-brand-indigo" />
                Update Status
              </h2>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              >
                <option value="">Choose next status...</option>
                {allowedTransitions.map((st) => (
                  <option key={st} value={st}>
                    Move to → {st}
                  </option>
                ))}
              </select>

              {needsResolution && (
                <textarea
                  rows={3}
                  value={resolutionDraft}
                  onChange={(e) => setResolutionDraft(e.target.value)}
                  placeholder="Describe the fix / resolution details (required)..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  required
                />
              )}

              {targetStatus && (
                <textarea
                  rows={2}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder={needsNote ? 'Reason / feedback (required)...' : 'Optional note...'}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  required={needsNote}
                />
              )}

              <button
                type="submit"
                disabled={!targetStatus || busyAction}
                className="w-full rounded-xl bg-brand-indigo px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                Update Status
              </button>
            </form>
          )}

          {/* Admin Assign Developer */}
          {isAdmin && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <UserCheck className="h-3.5 w-3.5 text-brand-blue" />
                Assign Developer
              </h2>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              >
                <option value="">Unassigned</option>
                {projectMembers.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleAssign}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              >
                Save Assignment
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Details
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Project</dt>
                <dd className="font-medium text-brand-indigo">
                  <Link to={`/projects/${bug.project?._id}`} className="hover:underline">
                    {bug.project?.name || '—'}
                  </Link>
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-navy-950 dark:text-white">{bug.category}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Reporter</dt>
                <dd className="font-medium text-navy-950 dark:text-white">
                  {bug.reporter?.name || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Assignee</dt>
                <dd className="font-medium text-navy-950 dark:text-white">
                  {bug.assignedTo?.name || 'Unassigned'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Environment</dt>
                <dd className="font-medium capitalize text-navy-950 dark:text-white">
                  {bug.environment}
                </dd>
              </div>
              {bug.browserOrOs && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Browser / OS</dt>
                  <dd className="text-right font-medium text-navy-950 dark:text-white">
                    {bug.browserOrOs}
                  </dd>
                </div>
              )}
              {bug.dueDate && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Due Date</dt>
                  <dd className="font-medium text-navy-950 dark:text-white">
                    {new Date(bug.dueDate).toLocaleDateString()}
                  </dd>
                </div>
              )}
              {bug.resolvedAt && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Resolved At</dt>
                  <dd className="text-xs text-status-success">
                    {new Date(bug.resolvedAt).toLocaleString()}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Created</dt>
                <dd className="text-xs text-slate-600 dark:text-slate-400">
                  {new Date(bug.createdAt).toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
