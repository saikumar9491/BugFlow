import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Save } from 'lucide-react';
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

export default function EditBugPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [bug, setBug] = useState(null);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm();

  useEffect(() => {
    api
      .get(`/bugs/${id}`)
      .then(({ data }) => {
        const b = data.bug;
        setBug(b);
        reset({
          title: b.title || '',
          description: b.description || '',
          category: b.category || 'Functional Bug',
          severity: b.severity || 'Moderate',
          priority: b.priority || 'Medium',
          environment: b.environment || 'development',
          browserOrOs: b.browserOrOs || '',
          stepsToReproduce: b.stepsToReproduce || '',
          expectedBehavior: b.expectedBehavior || '',
          actualBehavior: b.actualBehavior || '',
          errorMessage: b.errorMessage || '',
          codeSnippet: b.codeSnippet || '',
          dueDate: b.dueDate ? b.dueDate.slice(0, 10) : '',
          resolutionDetails: b.resolutionDetails || '',
        });
      })
      .catch((err) => {
        showToast(err.response?.data?.message || 'Unable to load bug.', 'error');
        navigate('/bugs');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, reset, showToast]);

  if (loading || !bug) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const isAdmin = user?.role === 'admin';
  const isDevOnlyEdit =
    !isAdmin && bug.reporter?._id !== user?._id && bug.assignedTo?._id === user?._id;

  const onSubmit = async (values) => {
    try {
      const payload = isDevOnlyEdit
        ? { resolutionDetails: values.resolutionDetails }
        : { ...values, dueDate: values.dueDate || null };
      await api.patch(`/bugs/${id}`, payload);
      showToast('Bug updated successfully.', 'success');
      navigate(`/bugs/${id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update bug.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
          Edit {bug.bugId}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {isDevOnlyEdit
            ? 'As the assigned developer, you can update resolution details.'
            : 'Update bug information and save changes.'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900"
      >
        {!isDevOnlyEdit && (
          <>
            <div>
              <label className="block text-sm font-medium">Title</label>
              <input
                type="text"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
                {...register('title', { required: true, minLength: 4 })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Description</label>
              <textarea
                rows={4}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
                {...register('description', { required: true, minLength: 10 })}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium">Category</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
                  {...register('category')}
                >
                  {BUG_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium">Severity</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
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
                <label className="block text-sm font-medium">Priority</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
                  {...register('priority')}
                >
                  {BUG_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium">Environment</label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
                  {...register('environment')}
                >
                  {BUG_ENVIRONMENTS.map((e) => (
                    <option key={e} value={e}>
                      {e}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium">Browser / OS</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
                  {...register('browserOrOs')}
                />
              </div>
              {isAdmin && (
                <div>
                  <label className="block text-sm font-medium">Due date</label>
                  <input
                    type="date"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
                    {...register('dueDate')}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium">Steps to reproduce</label>
              <textarea
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
                {...register('stepsToReproduce')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Error message / stack trace</label>
              <textarea
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-navy-950"
                {...register('errorMessage')}
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium">Resolution details</label>
          <textarea
            rows={3}
            placeholder="Summarize root cause and fix..."
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950"
            {...register('resolutionDetails')}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium dark:border-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-indigo px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
