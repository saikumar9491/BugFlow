export const ROLE_LABELS = {
  admin: 'Admin / Project Manager',
  developer: 'Developer',
  tester: 'Tester / QA Engineer',
};

export const ROLE_SHORT_LABELS = {
  admin: 'Admin / PM',
  developer: 'Developer',
  tester: 'Tester / QA',
};

export const ROLE_BADGE_CLASSES = {
  admin:
    'bg-brand-purple/10 text-brand-purple border border-brand-purple/25 dark:bg-brand-purple/20',
  developer:
    'bg-brand-blue/10 text-brand-blue border border-brand-blue/25 dark:bg-brand-blue/20',
  tester:
    'bg-status-success/10 text-status-success border border-status-success/25 dark:bg-status-success/20',
};

export const PROJECT_CATEGORIES = [
  'Web App',
  'Mobile App',
  'API / Backend',
  'Desktop',
  'DevOps / Cloud',
  'Other',
];

export const PROJECT_STATUSES = [
  'Planning',
  'Active',
  'On Hold',
  'Completed',
  'Archived',
];

export const BUG_CATEGORIES = [
  'UI/UX Bug',
  'Functional Bug',
  'Frontend Bug',
  'Backend Bug',
  'API Bug',
  'Database Bug',
  'Performance Bug',
  'Security Bug',
  'Compatibility Bug',
  'Validation Bug',
  'Authentication Bug',
  'Payment Bug',
  'Other',
];

export const BUG_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const BUG_SEVERITIES = ['Minor', 'Moderate', 'Major', 'Critical'];
export const BUG_STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Under Testing',
  'Resolved',
  'Closed',
  'Reopened',
  'Duplicate',
  'Rejected',
];
export const BUG_ENVIRONMENTS = ['development', 'staging', 'qa', 'production'];

export const PRIORITY_BADGE_CLASSES = {
  Low: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/20',
  Medium: 'bg-brand-blue/10 text-brand-blue border border-brand-blue/25',
  High: 'bg-status-warning/15 text-amber-700 dark:text-amber-300 border border-status-warning/30',
  Critical: 'bg-status-critical/10 text-status-critical border border-status-critical/25',
};

export const SEVERITY_BADGE_CLASSES = {
  Minor: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/20',
  Moderate: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25',
  Major: 'bg-orange-500/10 text-orange-600 dark:text-orange-300 border border-orange-500/25',
  Critical: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25',
};

export const STATUS_BADGE_CLASSES = {
  Open: 'bg-slate-500/10 text-slate-700 dark:text-slate-200 border border-slate-500/20',
  Assigned: 'bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/25',
  'In Progress': 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25',
  'Under Testing': 'bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/25',
  Resolved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25',
  Closed: 'bg-slate-700/10 text-slate-600 dark:text-slate-400 border border-slate-500/20',
  Reopened: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30',
  Duplicate: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 border border-zinc-500/25',
  Rejected: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25',
};

export const PROJECT_STATUS_CLASSES = {
  Planning: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  Active: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  'On Hold': 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  Completed: 'bg-brand-blue/10 text-brand-blue',
  Archived: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-400',
};
