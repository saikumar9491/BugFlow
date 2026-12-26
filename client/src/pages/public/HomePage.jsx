import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bug,
  CheckCircle2,
  CopyCheck,
  Kanban,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

const CORE_FEATURES = [
  {
    icon: Bug,
    title: 'Structured Bug Reporting',
    desc: 'Capture steps to reproduce, expected vs. actual behavior, stack traces, code snippets, environment details, and screenshots.',
  },
  {
    icon: Sparkles,
    title: 'AI Bug Analyzer',
    desc: 'Analyze error messages and code snippets for likely root causes, suggested fixes, test cases, and potential side effects.',
  },
  {
    icon: CopyCheck,
    title: 'Duplicate Bug Detection',
    desc: 'Compare new reports against existing bugs in the same project before submitting to reduce redundant tickets.',
  },
  {
    icon: Kanban,
    title: 'Role-Gated Kanban Board',
    desc: 'Move bugs across Open, Assigned, In Progress, Under Testing, Resolved, and Closed with server-validated transitions.',
  },
  {
    icon: ShieldCheck,
    title: 'Project Membership & RBAC',
    desc: 'Admin / PM, Developer, and Tester permissions enforced on both the React client and Express backend API.',
  },
  {
    icon: BarChart3,
    title: 'Database-Backed Analytics',
    desc: 'Track resolution rate, average resolution time, developer workload, and bug trends computed directly from MongoDB.',
  },
];

const WORKFLOW_STEPS = [
  'Tester reports a bug with reproduction steps, error logs, and screenshots.',
  'AI Bug Analyzer suggests likely root causes, severity, priority, and fixes.',
  'Admin / Project Manager reviews and assigns the bug to a project developer.',
  'Developer investigates, implements the fix, and moves status to Under Testing.',
  'Tester verifies the fix — approving it as Resolved or reopening with feedback.',
  'Dashboard metrics and activity timeline update directly from the database.',
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-950">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-indigo/25 bg-brand-indigo/10 px-3.5 py-1 text-xs font-semibold text-brand-indigo">
              <Sparkles className="h-3.5 w-3.5" />
              MERN Stack Bug Tracking + AI Debugging Assistant
            </div>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-navy-950 dark:text-white sm:text-5xl lg:text-6xl">
              Find Bugs Faster. Fix Smarter. Build Better.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              BugFlow AI combines intelligent debugging assistance, collaborative issue tracking,
              and real-time project insights to help development teams deliver reliable software.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-indigo px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-navy-950 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-900 dark:text-white dark:hover:bg-slate-800"
              >
                Explore Features
              </Link>
            </div>
          </div>

          {/* Illustrative Workspace Preview (no fabricated statistics) */}
          <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-slate-200 bg-surface-light p-3 shadow-xl dark:border-slate-800 dark:bg-navy-900">
            <div className="flex items-center justify-between rounded-t-xl border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-navy-950">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-status-critical/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-status-warning/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-status-success/70" />
                <span className="ml-2 text-xs font-medium text-slate-400">
                  Illustrative workspace layout preview
                </span>
              </div>
              <span className="rounded-md bg-brand-indigo/10 px-2 py-0.5 text-[11px] font-semibold text-brand-indigo">
                Live data loads after sign-in
              </span>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-4">
              {['Open', 'Assigned', 'In Progress', 'Under Testing'].map((col) => (
                <div
                  key={col}
                  className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-navy-950"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span>{col}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">
                      Column
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="rounded-lg border border-slate-200 bg-surface-light p-2.5 dark:border-slate-800 dark:bg-navy-900">
                      <div className="h-2.5 w-16 rounded bg-brand-indigo/30" />
                      <div className="mt-2 h-2.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
                      <div className="mt-1.5 h-2 w-2/3 rounded bg-slate-200/80 dark:bg-slate-800" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-red-200/70 bg-white p-8 dark:border-red-900/40 dark:bg-navy-900">
            <h2 className="text-xl font-bold text-navy-950 dark:text-white">
              Why Teams Lose Time on Bugs
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li>• Issues scattered across emails, chats, and spreadsheets.</li>
              <li>• Duplicate bug reports cluttering developer queues.</li>
              <li>• Missing stack traces, reproduction steps, and environment context.</li>
              <li>• Unclear ownership, inconsistent prioritization, and slow triage.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-emerald-200/70 bg-white p-8 dark:border-emerald-900/40 dark:bg-navy-900">
            <h2 className="text-xl font-bold text-navy-950 dark:text-white">
              How BugFlow AI Helps
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                One centralized, role-secured bug tracker per project.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                Structured AI debugging suggestions kept safely behind your backend API.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                Similarity checks before submission to prevent duplicate tickets.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                Auditable activity history for every assignment and status transition.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-navy-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-navy-950 dark:text-white">
              Built for Modern Engineering Workflows
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              Everything QA engineers, developers, and project managers need to triage and resolve
              software defects cleanly.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200 bg-surface-light p-6 transition hover:border-brand-indigo/40 dark:border-slate-800 dark:bg-navy-950"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-indigo/10 text-brand-indigo">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-navy-950 dark:text-white">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Debugging Example (from spec Section 11) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-navy-900 lg:grid lg:grid-cols-2">
          <div className="p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple/10 px-3 py-1 text-xs font-semibold text-brand-purple">
              <Sparkles className="h-3.5 w-3.5" />
              Example AI Analysis Output
            </span>
            <h2 className="mt-4 text-2xl font-bold text-navy-950 dark:text-white">
              Structured Debugging Suggestions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              AI responses are treated as recommendations requiring developer verification — never
              claimed as automatic fixes. BugFlow AI continues working even if no AI API key is
              configured.
            </p>
            <div className="mt-6 rounded-xl bg-navy-950 p-4 font-mono text-xs text-slate-200">
              <div className="text-slate-400">// Submitted error message</div>
              <div className="mt-1 text-red-400">
                TypeError: Cannot read properties of undefined (reading &apos;map&apos;)
              </div>
            </div>
          </div>
          <div className="border-t border-slate-200 bg-surface-light p-8 dark:border-slate-800 dark:bg-navy-950 lg:border-l lg:border-t-0">
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-semibold text-navy-950 dark:text-white">Possible cause</dt>
                <dd className="mt-1 text-slate-600 dark:text-slate-300">
                  The expected array is undefined when the component renders before data loads.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-navy-950 dark:text-white">Suggested solution</dt>
                <dd className="mt-1 text-slate-600 dark:text-slate-300">
                  Initialize state with an empty array (<code>useState([])</code>) and validate
                  the API response shape before calling <code>.map()</code>.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-navy-950 dark:text-white">
                  Recommended test cases
                </dt>
                <dd className="mt-1 text-slate-600 dark:text-slate-300">
                  Verify loading state, empty array response, and populated API response rendering.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-navy-900">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-navy-950 dark:text-white">
              How BugFlow AI Works
            </h2>
          </div>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORKFLOW_STEPS.map((step, idx) => (
              <li
                key={step}
                className="rounded-xl border border-slate-200 bg-surface-light p-5 dark:border-slate-800 dark:bg-navy-950"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-indigo text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Tech Stack + CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
          {['React + Vite', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'Mongoose', 'JWT Auth', 'Vitest', 'Supertest'].map(
            (tech) => (
              <span
                key={tech}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 dark:border-slate-700 dark:bg-navy-900"
              >
                {tech}
              </span>
            )
          )}
        </div>

        <div className="mx-auto mt-12 max-w-3xl rounded-2xl bg-navy-950 p-10 text-white dark:bg-brand-indigo">
          <Users className="mx-auto h-8 w-8 text-indigo-300 dark:text-white" />
          <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
            Ready to centralize your team&apos;s bug workflow?
          </h2>
          <p className="mt-3 text-sm text-slate-300 dark:text-indigo-100">
            Create a Developer or Tester account in seconds. Admin accounts are provisioned safely
            via environment-configured seeding.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-navy-950 transition hover:bg-slate-100"
            >
              Create Account
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/30 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Log In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
