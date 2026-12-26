import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bug,
  CopyCheck,
  Kanban,
  Lock,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

const SECTIONS = [
  {
    icon: Lock,
    title: 'Authentication & Role-Based Security',
    desc: 'Bcrypt password hashing, JWT authentication, protected routes, strict role guards (Admin/PM, Developer, Tester), and project-membership validation on every API request.',
  },
  {
    icon: Bug,
    title: 'Project & Bug Lifecycle Management',
    desc: 'Unique sequential IDs (BUG-001), 13 bug categories, severity and priority tracking, protected screenshot uploads, and server-validated status transitions with full activity logs.',
  },
  {
    icon: Kanban,
    title: 'Interactive Kanban Board',
    desc: 'Drag-and-drop columns for Open, Assigned, In Progress, Under Testing, Resolved, and Closed with instant backend updates and role checks.',
  },
  {
    icon: Sparkles,
    title: 'AI Bug Analyzer & Priority Suggestion',
    desc: 'Configurable server-side LLM integration returning structured root causes, code recommendations, severity/priority suggestions, debugging steps, and test cases.',
  },
  {
    icon: CopyCheck,
    title: 'Duplicate Bug Detection',
    desc: 'Similarity scoring against existing bugs in the same project before submission so teams avoid redundant reports without auto-deleting data.',
  },
  {
    icon: MessageSquare,
    title: 'Comments & Notifications',
    desc: 'Threaded comments, developer technical notes, tester feedback, and notifications for assignments, status updates, and priority changes.',
  },
  {
    icon: BarChart3,
    title: 'Live Dashboard & Analytics',
    desc: 'KPI cards and charts for resolution rate, average resolution time, developer workload, category distribution, and weekly/monthly trends calculated directly from MongoDB.',
  },
  {
    icon: Activity,
    title: 'Optional Advanced Modules (Phase 8)',
    desc: 'Planned after MVP sign-off: Error Log Analyzer for grouping repeated stack traces and SSRF-protected API Health Monitoring.',
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy-950 dark:text-white sm:text-4xl">
          Features Designed for Real Engineering Teams
        </h1>
        <p className="mt-4 text-slate-600 dark:text-slate-300">
          Every workflow in BugFlow AI is backed by MongoDB and enforced on the server — combining
          structured issue tracking with practical AI debugging assistance.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        {SECTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-indigo/10 text-brand-indigo">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-navy-950 dark:text-white">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          to="/register"
          className="rounded-xl bg-brand-indigo px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Get Started
        </Link>
        <Link
          to="/how-it-works"
          className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-slate-50 dark:border-slate-700 dark:bg-navy-900 dark:text-white"
        >
          See How It Works
        </Link>
      </div>
    </div>
  );
}
