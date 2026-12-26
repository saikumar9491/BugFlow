import { useState } from 'react';
import { Check, Copy, Sparkles, AlertTriangle } from 'lucide-react';
import { PriorityBadge, SeverityBadge } from '../bugs/Badges';

export default function AIAnalysisResult({ analysis }) {
  const [copied, setCopied] = useState(false);
  if (!analysis?.result) return null;
  const r = analysis.result;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(r.recommendedCode || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may fail in non-HTTPS contexts
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-brand-purple/30 bg-white p-6 shadow-sm dark:bg-navy-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-purple" />
          <h2 className="text-lg font-bold text-navy-950 dark:text-white">
            AI Debugging Analysis
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <SeverityBadge severity={r.suggestedSeverity} />
          <PriorityBadge priority={r.suggestedPriority} />
          {analysis.provider && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {analysis.provider} / {analysis.model}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          AI-generated suggestions require developer verification and testing before merging.
        </span>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-navy-950 dark:text-white">
          1. Error Explanation
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {r.errorExplanation}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-950">
          <h3 className="text-sm font-semibold text-navy-950 dark:text-white">
            2. Possible Root Causes
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            {r.rootCauses.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-950">
          <h3 className="text-sm font-semibold text-navy-950 dark:text-white">
            3. Suggested Solutions
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            {r.suggestedSolutions.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {r.recommendedCode && (
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-950 dark:text-white">
              4. Recommended Code Change
            </h3>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-status-success" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy code
                </>
              )}
            </button>
          </div>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-navy-950 p-4 text-xs text-slate-100">
            {r.recommendedCode}
          </pre>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-950">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Debugging Steps
          </h3>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
            {r.debuggingSteps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
        <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-950">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recommended Tests
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
            {r.recommendedTestCases.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-950">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Potential Side Effects
          </h3>
          {r.potentialSideEffects?.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
              {r.potentialSideEffects.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-400">None reported.</p>
          )}
        </div>
      </div>
    </div>
  );
}
