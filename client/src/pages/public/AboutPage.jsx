import { Bug, ShieldCheck, Sparkles } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-indigo text-white">
          <Bug className="h-6 w-6" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-navy-950 dark:text-white">
          About BugFlow AI
        </h1>
      </div>

      <p className="mt-6 text-base leading-relaxed text-slate-600 dark:text-slate-300">
        BugFlow AI is an intelligent bug tracking and management system built on the MERN stack
        (MongoDB, Express.js, React.js, Node.js). It brings together structured defect reporting,
        role-based collaboration, lifecycle auditing, database-driven analytics, and optional
        AI-assisted debugging.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
          <ShieldCheck className="h-6 w-6 text-status-success" />
          <h2 className="mt-3 text-lg font-semibold text-navy-950 dark:text-white">
            Security-First Architecture
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            All authorization rules, role restrictions, project membership checks, and bug status
            transitions are enforced server-side. Secrets and AI API keys never leave the backend.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
          <Sparkles className="h-6 w-6 text-brand-purple" />
          <h2 className="mt-3 text-lg font-semibold text-navy-950 dark:text-white">
            Human-in-the-Loop AI
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            AI analysis produces structured debugging suggestions for developer review — never
            unverified automatic changes. The application remains fully functional even without an
            AI provider key.
          </p>
        </div>
      </div>

      <p className="mt-8 rounded-xl border border-slate-200 bg-surface-light p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-navy-900 dark:text-slate-400">
        Developed for the Frigga Cloud Software Developer Intern technical assessment.
      </p>
    </div>
  );
}
