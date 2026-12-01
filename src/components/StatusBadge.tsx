import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Eye,
  Inbox,
  RefreshCw,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { Complaint, ComplaintPriority, ComplaintStatus } from '../types/domain';

export function isComplaintOverdue(complaint: Pick<Complaint, 'status' | 'dueAt'>): boolean {
  if (
    complaint.status === 'Resolved' ||
    complaint.status === 'Closed' ||
    complaint.status === 'Rejected'
  ) {
    return false;
  }
  return Date.now() > new Date(complaint.dueAt).getTime();
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatShortDate(iso);
}

const STATUS_STYLE: Record<
  ComplaintStatus,
  { text: string; bg: string; border: string; Icon: typeof Inbox }
> = {
  Submitted: {
    text: 'text-slate-700',
    bg: 'bg-slate-100',
    border: 'border-slate-200',
    Icon: Inbox,
  },
  'Under Review': {
    text: 'text-amber-800',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    Icon: Eye,
  },
  Assigned: {
    text: 'text-blue-800',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    Icon: UserCheck,
  },
  'In Progress': {
    text: 'text-indigo-800',
    bg: 'bg-indigo-50',
    border: 'border-indigo-200',
    Icon: Clock,
  },
  Resolved: {
    text: 'text-emerald-800',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    Icon: CheckCircle2,
  },
  Closed: {
    text: 'text-slate-600',
    bg: 'bg-slate-50',
    border: 'border-slate-200',
    Icon: Archive,
  },
  Rejected: {
    text: 'text-red-800',
    bg: 'bg-red-50',
    border: 'border-red-200',
    Icon: XCircle,
  },
  Reopened: {
    text: 'text-orange-800',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    Icon: RefreshCw,
  },
};

export function StatusTag({ status }: { status: ComplaintStatus }) {
  const cfg = STATUS_STYLE[status] ?? STATUS_STYLE.Submitted;
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

const PRIORITY_STYLE: Record<ComplaintPriority, { text: string; bg: string; border: string }> = {
  Low: {
    text: 'text-slate-600',
    bg: 'bg-slate-50',
    border: 'border-slate-200',
  },
  Medium: {
    text: 'text-blue-700',
    bg: 'bg-blue-50/70',
    border: 'border-blue-200',
  },
  High: {
    text: 'text-amber-800',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
  },
  Urgent: {
    text: 'text-red-800',
    bg: 'bg-red-50',
    border: 'border-red-200',
  },
};

export function PriorityTag({ priority }: { priority: ComplaintPriority }) {
  const cfg = PRIORITY_STYLE[priority] ?? PRIORITY_STYLE.Medium;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {priority === 'Urgent' && <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />}
      <span>{priority}</span>
    </span>
  );
}
