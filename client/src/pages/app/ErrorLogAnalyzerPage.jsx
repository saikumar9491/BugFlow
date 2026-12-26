import { useState } from 'react';
import { AlertTriangle, FileText, Sparkles, Upload } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import AIAnalysisResult from '../../components/ai/AIAnalysisResult';
import Spinner from '../../components/ui/Spinner';

export default function ErrorLogAnalyzerPage() {
  const { showToast } = useToast();
  const [logText, setLogText] = useState('');
  const [logFile, setLogFile] = useState(null);
  const [includeAI, setIncludeAI] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!logFile && !logText.trim()) {
      showToast('Paste log text or upload a .log/.txt/.json file.', 'error');
      return;
    }

    setLoading(true);
    try {
      let data;
      if (logFile) {
        const fd = new FormData();
        fd.append('logFile', logFile);
        fd.append('includeAI', String(includeAI));
        ({ data } = await api.post('/logs/analyze', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        }));
      } else {
        ({ data } = await api.post('/logs/analyze', { logText, includeAI }));
      }
      setResult(data);
      showToast('Error log analyzed successfully.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Log analysis failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-navy-950 dark:text-white">
          <FileText className="h-6 w-6 text-brand-blue" />
          Error Log Analyzer
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Parse timestamps, count errors and warnings, group repeated errors, and highlight stack
          traces.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Do not upload logs containing passwords, secrets, tokens, or personal customer data.
          Uploaded files are parsed strictly as text and never executed.
        </span>
      </div>

      <form
        onSubmit={handleAnalyze}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900"
      >
        <textarea
          rows={7}
          value={logText}
          onChange={(e) => setLogText(e.target.value)}
          placeholder="Paste error logs here..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3.5 py-2 text-xs font-medium hover:border-brand-indigo dark:border-slate-700">
            <Upload className="h-4 w-4 text-brand-indigo" />
            <span>{logFile ? logFile.name : 'Or upload .log / .txt / .json (max 2 MB)'}</span>
            <input
              type="file"
              accept=".log,.txt,.json,text/plain,application/json"
              className="sr-only"
              onChange={(e) => setLogFile(e.target.files?.[0] || null)}
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeAI}
              onChange={(e) => setIncludeAI(e.target.checked)}
            />
            <Sparkles className="h-3.5 w-3.5 text-brand-purple" />
            Include AI suggestion (if key configured)
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-indigo px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading && <Spinner size="sm" className="border-white border-t-transparent" />}
            Analyze Logs
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">
              <div className="text-xs text-slate-500">Total Lines</div>
              <div className="mt-1 text-2xl font-bold">{result.analysis.summary.totalLines}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">
              <div className="text-xs text-slate-500">Error Entries</div>
              <div className="mt-1 text-2xl font-bold text-status-critical">
                {result.analysis.summary.errorCount}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">
              <div className="text-xs text-slate-500">Warnings</div>
              <div className="mt-1 text-2xl font-bold text-status-warning">
                {result.analysis.summary.warningCount}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900">
              <div className="text-xs text-slate-500">Unique Error Groups</div>
              <div className="mt-1 text-2xl font-bold text-brand-indigo">
                {result.analysis.summary.uniqueErrorGroups}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
            <h2 className="text-base font-semibold">Grouped Errors by Frequency</h2>
            {result.analysis.groupedErrors.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No error entries detected.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {result.analysis.groupedErrors.map((g, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-4 py-3 text-xs">
                    <div className="min-w-0 font-mono text-slate-700 dark:text-slate-200">
                      <div className="break-all">{g.sample}</div>
                      {g.firstSeen && (
                        <div className="mt-1 text-[11px] text-slate-400">
                          First: {g.firstSeen} · Last: {g.lastSeen}
                        </div>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full bg-status-critical/10 px-2.5 py-0.5 font-bold text-status-critical">
                      {g.count}×
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {result.analysis.stackTraces.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
              <h2 className="text-base font-semibold">Detected Stack Traces</h2>
              <div className="mt-3 space-y-3">
                {result.analysis.stackTraces.map((st, idx) => (
                  <pre
                    key={idx}
                    className="overflow-x-auto rounded-xl bg-navy-950 p-4 text-xs text-red-300"
                  >
                    {st}
                  </pre>
                ))}
              </div>
            </div>
          )}

          {result.aiSuggestion && <AIAnalysisResult analysis={result.aiSuggestion} />}
        </div>
      )}
    </div>
  );
}
