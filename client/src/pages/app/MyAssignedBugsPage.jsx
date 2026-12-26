import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import { PriorityBadge, StatusBadge } from '../../components/bugs/Badges';
import Spinner from '../../components/ui/Spinner';

export default function MyAssignedBugsPage() {
  const { showToast } = useToast();
  const [bugs, setBugs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/bugs/my-assigned')
      .then(({ data }) => setBugs(data.bugs))
      .catch(() => showToast('Failed to load assigned bugs.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const activeCount = bugs.filter(
    (b) => !['Resolved', 'Closed', 'Duplicate', 'Rejected'].includes(b.status)
  ).length;
  const resolvedCount = bugs.filter((b) =>
    ['Resolved', 'Closed'].includes(b.status)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
            My Assigned Bugs
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Personal workload and completed tasks assigned to you.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-center dark:border-slate-800 dark:bg-navy-900">
            <div className="text-lg font-bold text-brand-indigo">{activeCount}</div>
            <div className="text-[11px] text-slate-500">Active</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-center dark:border-slate-800 dark:bg-navy-900">
            <div className="text-lg font-bold text-status-success">{resolvedCount}</div>
            <div className="text-[11px] text-slate-500">Completed</div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900">
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : bugs.length === 0 ? (
          <div className="py-16 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              No bugs are currently assigned to you.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {bugs.map((bug) => (
              <Link
                key={bug._id}
                to={`/bugs/${bug._id}`}
                className="flex flex-col justify-between gap-2 px-5 py-4 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-brand-indigo">
                      {bug.bugId}
                    </span>
                    <span className="truncate font-semibold text-navy-950 dark:text-white">
                      {bug.title}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {bug.project?.name || '—'} · {bug.category}
                    {bug.dueDate && ` · Due ${new Date(bug.dueDate).toLocaleDateString()}`}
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
    </div>
  );
}
