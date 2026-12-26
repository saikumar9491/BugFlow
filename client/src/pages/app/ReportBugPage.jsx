import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { AlertTriangle, Bug, CopyCheck, Sparkles, Upload } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import {
  BUG_CATEGORIES,
  BUG_ENVIRONMENTS,
  BUG_PRIORITIES,
  BUG_SEVERITIES,
} from '../../utils/constants';
import Spinner from '../../components/ui/Spinner';

export default function ReportBugPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';

  const [projects, setProjects] = useState([]);
  const [screenshot, setScreenshot] = useState(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [duplicates, setDuplicates] = useState([]);
  const [priorityRec, setPriorityRec] = useState(null);
  const [checkingDup, setCheckingDup] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      project: searchParams.get('project') || '',
      title: '',
      description: '',
      category: 'Functional Bug',
      severity: 'Moderate',
      priority: 'Medium',
      stepsToReproduce: '',
      expectedBehavior: '',
      actualBehavior: '',
      errorMessage: '',
      codeSnippet: '',
      browserOrOs: '',
      environment: 'development',
      assignedTo: '',
      dueDate: '',
    },
  });

  const selectedProjectId = watch('project');
  const titleVal = watch('title');
  const descVal = watch('description');
  const categoryVal = watch('category');
  const errorVal = watch('errorMessage');
  const selectedProject = projects.find((p) => p._id === selectedProjectId);
  const assignableMembers = (selectedProject?.members || [])
    .map((m) => m.user)
    .filter((u) => u && (u.role === 'developer' || u.role === 'admin'));

  useEffect(() => {
    api
      .get('/projects')
      .then(({ data }) => {
        setProjects(data.projects);
        if (!searchParams.get('project') && data.projects.length === 1) {
          setValue('project', data.projects[0]._id);
        }
      })
      .catch(() => showToast('Failed to load projects.', 'error'))
      .finally(() => setLoadingProjects(false));
  }, [searchParams, setValue, showToast]);

  useEffect(() => {
    if (!selectedProjectId || (titleVal.trim().length < 4 && descVal.trim().length < 10)) {
      setDuplicates([]);
      return;
    }
    const timer = setTimeout(() => {
      setCheckingDup(true);
      api
        .post('/bugs/check-duplicates', {
          project: selectedProjectId,
          title: titleVal,
          description: descVal,
        })
        .then(({ data }) => setDuplicates(data.matches || []))
        .catch(() => setDuplicates([]))
        .finally(() => setCheckingDup(false));
    }, 500);
    return () => clearTimeout(timer);
  }, [selectedProjectId, titleVal, descVal]);

  const handleRecommendPriority = async () => {
    try {
      const { data } = await api.post('/bugs/recommend-priority', {
        title: titleVal,
        description: descVal,
        errorMessage: errorVal,
        category: categoryVal,
      });
      setPriorityRec(data);
    } catch {
      showToast('Could not generate priority recommendation.', 'error');
    }
  };

  const onSubmit = async (values) => {
    try {
      const payload = {
        ...values,
        assignedTo: isAdmin && values.assignedTo ? values.assignedTo : null,
        dueDate: values.dueDate || null,
        aiRecommendedPriority: priorityRec?.recommendedPriority || null,
        aiPriorityReason: priorityRec?.reason || '',
      };
      const { data } = await api.post('/bugs', payload);
      const createdBug = data.bug;

      if (screenshot) {
        const formData = new FormData();
        formData.append('screenshot', screenshot);
        try {
          await api.post(`/bugs/${createdBug._id}/attachments`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        } catch (uploadErr) {
          showToast(
            `Bug ${createdBug.bugId} created, but screenshot upload failed: ${
              uploadErr.response?.data?.message || 'Invalid file'
            }`,
            'error'
          );
          navigate(`/bugs/${createdBug._id}`);
          return;
        }
      }

      showToast(`Bug ${createdBug.bugId} reported successfully.`, 'success');
      navigate(`/bugs/${createdBug._id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to report bug.', 'error');
    }
  };

  if (loadingProjects) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
          Report a Bug
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Provide clear reproduction steps and context so developers can resolve it quickly.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Do not include API keys, passwords, tokens, or personal customer data in error messages,
          code snippets, or screenshots.
        </span>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Project *
            </label>
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('project', { required: 'Select a project' })}
            >
              <option value="">Select project...</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
            {errors.project && (
              <p className="mt-1 text-xs text-status-critical">{errors.project.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Category *
            </label>
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('category')}
            >
              {BUG_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Bug title *
          </label>
          <input
            type="text"
            placeholder="e.g. Login button does not submit form on Safari"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            {...register('title', {
              required: 'Title is required',
              minLength: { value: 4, message: 'At least 4 characters' },
            })}
          />
          {errors.title && (
            <p className="mt-1 text-xs text-status-critical">{errors.title.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Detailed description *
          </label>
          <textarea
            rows={4}
            placeholder="Describe the issue clearly..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            {...register('description', {
              required: 'Description is required',
              minLength: { value: 10, message: 'At least 10 characters' },
            })}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-status-critical">{errors.description.message}</p>
          )}
        </div>

        {/* Duplicate Bug Detection Banner */}
        {(checkingDup || duplicates.length > 0) && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-indigo">
              <CopyCheck className="h-4 w-4" />
              {checkingDup
                ? 'Checking for potentially similar bugs in this project...'
                : `Found ${duplicates.length} potentially similar bug(s) in this project`}
            </div>
            {duplicates.length > 0 && (
              <ul className="mt-2.5 space-y-1.5 text-xs">
                {duplicates.map((dup) => (
                  <li
                    key={dup._id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 dark:bg-navy-900"
                  >
                    <Link
                      to={`/bugs/${dup._id}`}
                      target="_blank"
                      className="truncate font-medium text-navy-950 hover:text-brand-indigo dark:text-white"
                    >
                      <span className="mr-1.5 font-mono font-bold text-brand-indigo">
                        {dup.bugId}
                      </span>
                      {dup.title}
                    </Link>
                    <span className="shrink-0 rounded-full bg-brand-purple/10 px-2 py-0.5 font-semibold text-brand-purple">
                      {dup.similarityScore}% match
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Severity
            </label>
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('severity')}
            >
              {BUG_SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Priority
              </label>
              <button
                type="button"
                onClick={handleRecommendPriority}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-purple hover:underline"
              >
                <Sparkles className="h-3 w-3" />
                Suggest
              </button>
            </div>
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('priority')}
            >
              {BUG_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            {priorityRec && (
              <div className="mt-1.5 rounded-lg bg-brand-purple/10 px-2.5 py-1.5 text-[11px] text-purple-800 dark:text-purple-200">
                Suggested: <strong>{priorityRec.recommendedPriority}</strong> — {priorityRec.reason}{' '}
                <button
                  type="button"
                  onClick={() => setValue('priority', priorityRec.recommendedPriority)}
                  className="font-semibold underline"
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Environment
            </label>
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('environment')}
            >
              {BUG_ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env.charAt(0).toUpperCase() + env.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Steps to reproduce
          </label>
          <textarea
            rows={3}
            placeholder={'1. Go to /login\n2. Enter valid credentials\n3. Click Sign In'}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            {...register('stepsToReproduce')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Expected behavior
            </label>
            <textarea
              rows={2}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('expectedBehavior')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Actual behavior
            </label>
            <textarea
              rows={2}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('actualBehavior')}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Error message / stack trace
          </label>
          <textarea
            rows={3}
            placeholder="Paste console error or stack trace..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            {...register('errorMessage')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Relevant code snippet
          </label>
          <textarea
            rows={3}
            placeholder="Optional code snippet related to the issue..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs outline-none focus:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            {...register('codeSnippet')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Browser / OS
            </label>
            <input
              type="text"
              placeholder="e.g. Chrome 131 / Windows 11"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('browserOrOs')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Due date
            </label>
            <input
              type="date"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              {...register('dueDate')}
            />
          </div>
          {isAdmin && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Assign developer
              </label>
              <select
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                {...register('assignedTo')}
              >
                <option value="">Leave unassigned (Open)</option>
                {assignableMembers.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Screenshot attachment (PNG, JPEG, WEBP, GIF — max 5 MB)
          </label>
          <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-surface-light px-4 py-5 text-sm text-slate-600 hover:border-brand-indigo dark:border-slate-700 dark:bg-navy-950 dark:text-slate-300">
            <Upload className="h-4 w-4 text-brand-indigo" />
            <span>{screenshot ? screenshot.name : 'Click to attach screenshot'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => setScreenshot(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium dark:border-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || projects.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-indigo px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {isSubmitting ? (
              <Spinner size="sm" className="border-white border-t-transparent" />
            ) : (
              <Bug className="h-4 w-4" />
            )}
            Submit Bug Report
          </button>
        </div>
      </form>
    </div>
  );
}
