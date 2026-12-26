import {
  PRIORITY_BADGE_CLASSES,
  SEVERITY_BADGE_CLASSES,
  STATUS_BADGE_CLASSES,
} from '../../utils/constants';

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STATUS_BADGE_CLASSES[status] || STATUS_BADGE_CLASSES.Open
      }`}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        PRIORITY_BADGE_CLASSES[priority] || PRIORITY_BADGE_CLASSES.Medium
      }`}
    >
      {priority}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        SEVERITY_BADGE_CLASSES[severity] || SEVERITY_BADGE_CLASSES.Moderate
      }`}
    >
      {severity}
    </span>
  );
}
