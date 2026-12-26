import { useEffect, useState } from 'react';
import { AlertTriangle, History, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import AIAnalysisResult from '../../components/ai/AIAnalysisResult';
import Spinner from '../../components/ui/Spinner';

export default function AIBugAnalyzerPage() {
  const { showToast } = useToast();

  const [status, setStatus] = useState(null);
  const [bugs, setBugs] = useState([]);
  const [history, setHistory] = useState([]);
  const [latest, setLatest] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const [form, setForm] = useState({
    bugId: '',
    language: 'JavaScript',
    framework: 'React',
    errorMessage: '',
    stackTrace: '',
    description: '',
    codeSnippet: '',
  });

  useEffect(() => {
    Promise.all([
      api.get('/ai/status'),
      api.get('/bugs', { params: { limit: 50 } }),
      api.get('/ai/history'),
    ])
      .then(([stRes, bugRes, histRes]) => {
        setStatus(stRes.data);
        setBugs(bugRes.data.bugs || []);
        setHistory(histRes.data.analyses || []);
      })
      .catch(() => {});
  }, []);

  const handleSelectBug = (bugObjectId) => {
    setForm((prev) => ({ ...prev, bugId: bugObjectId }));
    const found = bugs.find((b) => b._id === bugObjectId);
    if (found) {
      setForm((prev) => ({
        ...prev,
        bugId: bugObjectId,
        description: found.description || prev.description,
        errorMessage: found.errorMessage || prev.errorMessage,
        codeSnippet: found.codeSnippet || prev.codeSnippet,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const payload = {
        ...form,
        bugId: form.bugId || null,
      };
      const { data } = await api.post('/ai/analyze', payload);
      setLatest(data.analysis);
      setHistory((prev) => [data.analysis, ...prev]);
      showToast('AI analysis completed.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'AI analysis failed.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
            <Sparkles className="h-6 w-6 text-brand-purple" />
            AI Bug Analyzer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Analyze error messages, stack traces, and code snippets using your server-configured
            LLM provider.
          </p>
        </div>

        <span
          className={`inline-flex self-start rounded-full px-3 py-1 text-xs font-semibold sm:self-auto ${
            status?.configured
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
          }`}
        >
          {status?.configured
            ? `Configured: ${status.provider} (${status.model})`
            : 'AI Key Not Configured (Optional)'}
        </span>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Security reminder: Never submit credentials, API keys, JWT tokens, or personal user data
          in error logs or code snippets.
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Link to existing bug (optional)
            </label>
            <select
              value={form.bugId}
              onChange={(e) => handleSelectBug(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            >
              <option value="">Standalone analysis</option>
              {bugs.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.bugId} — {b.title.slice(0, 40)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Language
            </label>
            <input
              type="text"
              value={form.language}
              onChange={(e) => setForm((p) => ({ ...p, language: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Framework
            </label>
            <input
              type="text"
              value={form.framework}
              onChange={(e) => setForm((p) => ({ ...p, framework: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Error message
          </label>
          <input
            type="text"
            value={form.errorMessage}
            onChange={(e) => setForm((p) => ({ ...p, errorMessage: e.target.value }))}
            placeholder="e.g. TypeError: Cannot read properties of undefined (reading 'map')"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Bug description
          </label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describe what happened..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Stack trace
            </label>
            <textarea
              rows={4}
              value={form.stackTrace}
              onChange={(e) => setForm((p) => ({ ...p, stackTrace: e.target.value }))}
              placeholder="Paste stack trace..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Relevant code snippet
            </label>
            <textarea
              rows={4}
              value={form.codeSnippet}
              onChange={(e) => setForm((p) => ({ ...p, codeSnippet: e.target.value }))}
              placeholder="Paste relevant code..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {!status?.configured && (
            <p className="text-xs text-slate-500">
              To enable live analysis, set <code>AI_PROVIDER</code>, <code>AI_MODEL</code>, and{' '}
              <code>AI_API_KEY</code> in <code>server/.env</code>.
            </p>
          )}
          <button
            type="submit"
            disabled={analyzing}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-brand-purple px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-500 disabled:opacity-60"
          >
            {analyzing ? (
              <Spinner size="sm" className="border-white border-t-transparent" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {analyzing ? 'Analyzing...' : 'Analyze Bug'}
          </button>
        </div>
      </form>

      {latest && <AIAnalysisResult analysis={latest} />}

      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
          <h2 className="flex items-center gap-2 text-base font-semibold text-navy-950 dark:text-white">
            <History className="h-4 w-4 text-brand-indigo" />
            Recent Analyses ({history.length})
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => setLatest(item)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-navy-950 dark:text-white">
                    {item.input?.errorMessage ||
                      item.input?.description?.slice(0, 70) ||
                      'Analysis'}
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.bug?.bugId ? `Linked: ${item.bug.bugId} · ` : 'Standalone · '}
                    {new Date(item.createdAt).toLocaleString()}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold text-brand-purple">
                  View →
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
