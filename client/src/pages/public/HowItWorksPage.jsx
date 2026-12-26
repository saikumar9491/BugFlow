import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Report a Bug',
    desc: 'A Tester logs the bug with a title, category, severity, priority, reproduction steps, expected/actual behavior, error message, code snippet, and screenshot.',
  },
  {
    step: '02',
    title: 'Check Duplicates & Analyze with AI',
    desc: 'BugFlow compares the report against existing project bugs and optionally sends error context to the backend AI analyzer for root-cause suggestions.',
  },
  {
    step: '03',
    title: 'Assign & Prioritize',
    desc: 'An Admin / Project Manager reviews the AI-recommended priority, overrides it if needed, and assigns the bug to a project developer.',
  },
  {
    step: '04',
    title: 'Fix & Move to Under Testing',
    desc: 'The Developer investigates, records technical notes and resolution details, and moves the bug from In Progress to Under Testing.',
  },
  {
    step: '05',
    title: 'Verify, Resolve, or Reopen',
    desc: 'The Tester verifies the fix. Passing fixes move to Resolved (and Closed); failing fixes move to Reopened with feedback logged in the timeline.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-navy-950 dark:text-white sm:text-4xl">
        How BugFlow AI Works
      </h1>
      <p className="mt-4 max-w-2xl text-slate-600 dark:text-slate-300">
        A clear, auditable lifecycle connecting QA testers, developers, and project managers from
        discovery through verification.
      </p>

      <div className="mt-12 space-y-4">
        {STEPS.map((item) => (
          <div
            key={item.step}
            className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900 sm:flex-row sm:items-start"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-indigo text-sm font-bold text-white">
              {item.step}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-navy-950 dark:text-white">{item.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10">
        <Link
          to="/register"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-indigo px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Create Your Account
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
