import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, Eye, EyeOff, Search, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { PriorityBadge } from '../../components/bugs/Badges';
import { BUG_PRIORITIES } from '../../utils/constants';
import Spinner from '../../components/ui/Spinner';

const PRIMARY_COLUMNS = [
  'Open',
  'Assigned',
  'In Progress',
  'Under Testing',
  'Resolved',
  'Closed',
];

const SECONDARY_COLUMNS = ['Reopened', 'Duplicate', 'Rejected'];

const COLUMN_ACCENT = {
  Open: 'border-t-slate-400',
  Assigned: 'border-t-brand-blue',
  'In Progress': 'border-t-brand-indigo',
  'Under Testing': 'border-t-brand-purple',
  Resolved: 'border-t-status-success',
  Closed: 'border-t-slate-600',
  Reopened: 'border-t-status-warning',
  Duplicate: 'border-t-zinc-500',
  Rejected: 'border-t-status-critical',
};

function KanbanCard({ bug }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: bug._id,
    data: { bug },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.55 : 1,
  };

  const initials = bug.assignedTo?.name
    ? bug.assignedTo.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="cursor-grab rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-brand-indigo/50 active:cursor-grabbing dark:border-slate-700 dark:bg-navy-950"
    >
      <div className="flex items-center justify-between gap-2">
        <Link
          to={`/bugs/${bug._id}`}
          onClick={(e) => e.stopPropagation()}
          className="font-mono text-xs font-bold text-brand-indigo hover:underline"
        >
          {bug.bugId}
        </Link>
        <PriorityBadge priority={bug.priority} />
      </div>

      <Link
        to={`/bugs/${bug._id}`}
        onClick={(e) => e.stopPropagation()}
        className="mt-2 block text-sm font-semibold leading-snug text-navy-950 hover:text-brand-indigo dark:text-white"
      >
        {bug.title}
      </Link>

      <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
        {bug.project?.name || '—'}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
        {bug.dueDate ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <Calendar className="h-3 w-3" />
            {new Date(bug.dueDate).toLocaleDateString()}
          </span>
        ) : (
          <span className="text-[11px] text-slate-400">No due date</span>
        )}
        {initials ? (
          <span
            title={bug.assignedTo.name}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-indigo/15 text-[10px] font-bold text-brand-indigo"
          >
            {initials}
          </span>
        ) : (
          <span className="text-[10px] text-slate-400">Unassigned</span>
        )}
      </div>
    </div>
  );
}

function KanbanColumn({ status, bugs }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[420px] w-72 shrink-0 flex-col rounded-2xl border border-slate-200 border-t-4 bg-surface-light p-3 transition dark:border-slate-800 dark:bg-navy-900 ${
        COLUMN_ACCENT[status] || 'border-t-slate-400'
      } ${isOver ? 'ring-2 ring-brand-indigo/40' : ''}`}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          {status}
        </h2>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 shadow-sm dark:bg-navy-950 dark:text-slate-300">
          {bugs.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5">
        {bugs.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-slate-800">
            Drop bugs here
          </div>
        ) : (
          bugs.map((bug) => <KanbanCard key={bug._id} bug={bug} />)
        )}
      </div>
    </div>
  );
}

export default function KanbanBoardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showSecondary, setShowSecondary] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal state when drop needs a note or resolutionDetails
  const [pendingMove, setPendingMove] = useState(null);
  const [modalText, setModalText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  useEffect(() => {
    api
      .get('/projects')
      .then(({ data }) => setProjects(data.projects))
      .catch(() => {});
  }, []);

  const fetchBugs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (projectFilter) params.project = projectFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/bugs', { params });
      setBugs(data.bugs || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load Kanban board.', 'error');
    } finally {
      setLoading(false);
    }
  }, [projectFilter, priorityFilter, search, showToast]);

  useEffect(() => {
    const t = setTimeout(fetchBugs, 200);
    return () => clearTimeout(t);
  }, [fetchBugs]);

  const executeTransition = async (bugId, targetStatus, extra = {}) => {
    try {
      const { data } = await api.patch(`/bugs/${bugId}/status`, {
        status: targetStatus,
        ...extra,
      });
      setBugs((prev) => prev.map((b) => (b._id === bugId ? data.bug : b)));
      showToast(`Moved ${data.bug.bugId} to ${targetStatus}.`, 'success');
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Transition not permitted for your role or current status.',
        'error'
      );
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over) return;

    const bugId = active.id;
    const targetStatus = over.id;
    const bug = bugs.find((b) => b._id === bugId);
    if (!bug || bug.status === targetStatus) return;

    const needsNote = ['Reopened', 'Rejected'].includes(targetStatus);
    const needsResolution =
      targetStatus === 'Under Testing' &&
      user?.role === 'developer' &&
      !bug.resolutionDetails?.trim();

    if (needsNote || needsResolution) {
      setModalText('');
      setPendingMove({ bug, targetStatus, needsNote, needsResolution });
      return;
    }

    await executeTransition(bugId, targetStatus);
  };

  const handleConfirmMove = async (e) => {
    e.preventDefault();
    if (!pendingMove || !modalText.trim()) return;
    setSubmitting(true);
    const extra = pendingMove.needsResolution
      ? { resolutionDetails: modalText.trim() }
      : { note: modalText.trim() };
    await executeTransition(pendingMove.bug._id, pendingMove.targetStatus, extra);
    setSubmitting(false);
    setPendingMove(null);
    setModalText('');
  };

  const columns = showSecondary
    ? [...PRIMARY_COLUMNS, ...SECONDARY_COLUMNS]
    : PRIMARY_COLUMNS;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
            Kanban Board
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Drag and drop bugs between columns. Permissions and transitions are validated on the
            server.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSecondary((prev) => !prev)}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 sm:self-auto"
        >
          {showSecondary ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {showSecondary ? 'Hide Secondary Statuses' : 'Show Reopened / Duplicate / Rejected'}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search BUG-ID or title..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white"
          />
        </div>
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          <option value="">All Priorities</option>
          {BUG_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {columns.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                bugs={bugs.filter((b) => b.status === status)}
              />
            ))}
          </div>
        </DndContext>
      )}

      {/* Modal for transitions requiring note or resolutionDetails */}
      {pendingMove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleConfirmMove}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-navy-900"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-950 dark:text-white">
                Move {pendingMove.bug.bugId} → {pendingMove.targetStatus}
              </h2>
              <button
                type="button"
                onClick={() => setPendingMove(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {pendingMove.needsResolution
                ? 'Please provide resolution details before moving this bug to Under Testing.'
                : `Please provide a reason or feedback note for moving to ${pendingMove.targetStatus}.`}
            </p>
            <textarea
              rows={4}
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              required
              autoFocus
              className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              placeholder={
                pendingMove.needsResolution ? 'Summary of fix...' : 'Reason / feedback...'
              }
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingMove(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-medium dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !modalText.trim()}
                className="rounded-xl bg-brand-indigo px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                Confirm Move
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
