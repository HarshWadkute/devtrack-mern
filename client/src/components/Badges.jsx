import React from 'react';

const STATUS_CLASS_MAP = {
  Open: 'badge-status-open',
  'In Progress': 'badge-status-progress',
  Resolved: 'badge-status-resolved',
  Closed: 'badge-status-closed',
  Reopened: 'badge-status-reopened'
};

const PRIORITY_CLASS_MAP = {
  Low: 'badge-priority-low',
  Medium: 'badge-priority-medium',
  High: 'badge-priority-high',
  Critical: 'badge-priority-critical'
};

export function StatusBadge({ status }) {
  const cls = STATUS_CLASS_MAP[status] || 'badge-neutral';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const cls = PRIORITY_CLASS_MAP[priority] || 'badge-neutral';
  return <span className={`badge ${cls}`}>{priority}</span>;
}

export function CategoryBadge({ category }) {
  return <span className="badge badge-category">{category}</span>;
}

export function formatDateTime(value) {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}
