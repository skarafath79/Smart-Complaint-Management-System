import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Star,
  User as UserIcon,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useFeedback } from '../components/FeedbackUI';
import type {
  Complaint,
  ComplaintPriority,
  ComplaintStatus,
  Department,
  PublicUser,
} from '../types/domain';
import { COMPLAINT_PRIORITIES, COMPLAINT_STATUSES } from '../types/domain';
import type { AppRoute } from './LandingPage';
import {
  formatDateTime,
  isComplaintOverdue,
  PriorityTag,
  StatusTag,
} from '../components/StatusBadge';

interface ComplaintDetailPageProps {
  complaintId: string;
  user: PublicUser;
  departments: Department[];
  onUpdated: (complaint: Complaint) => void;
  onNavigate: (route: AppRoute, param?: string) => void;
  onSwitchToAdmin?: (complaintId: string) => void;
}

const WORKFLOW_STEPS: ComplaintStatus[] = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

export function ComplaintDetailPage({
  complaintId,
  user,
  departments,
  onUpdated,
  onNavigate,
  onSwitchToAdmin,
}: ComplaintDetailPageProps) {
  const { notify, confirm } = useFeedback();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // User reopen state
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopenLoading, setReopenLoading] = useState(false);

  // User feedback state
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  // Admin management state
  const [adminStatus, setAdminStatus] = useState<ComplaintStatus>('Submitted');
  const [adminPriority, setAdminPriority] = useState<ComplaintPriority>('Medium');
  const [adminDeptId, setAdminDeptId] = useState<string>('');
  const [adminStaff, setAdminStaff] = useState<string>('');
  const [adminInternalNotes, setAdminInternalNotes] = useState('');
  const [adminResolutionComment, setAdminResolutionComment] = useState('');
  const [adminRejectionReason, setAdminRejectionReason] = useState('');
  const [adminStatusNote, setAdminStatusNote] = useState('');
  const [adminSaving, setAdminSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getComplaint(complaintId)
      .then((res) => {
        if (!active) return;
        const c = res.complaint;
        setComplaint(c);
        setAdminStatus(c.status);
        setAdminPriority(c.priority);
        setAdminDeptId(c.departmentId ?? '');
        setAdminStaff(c.assignedStaff ?? '');
        setAdminInternalNotes(c.internalNotes ?? '');
        setAdminResolutionComment(c.resolutionComment ?? '');
        setAdminRejectionReason(c.rejectionReason ?? '');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load complaint details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [complaintId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-base font-semibold text-slate-900">Unable to load complaint</p>
        <p className="text-sm text-red-700 mt-1">{error || 'Complaint not found.'}</p>
        <button
          type="button"
          onClick={() => onNavigate(user.role === 'admin' ? 'admin-complaints' : 'my-complaints')}
          className="mt-4 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  const overdue = isComplaintOverdue(complaint);
  const selectedDepartment = departments.find((d) => d.id === adminDeptId);
  const staffSuggestions = selectedDepartment?.staff ?? [];
  const stepIndex = WORKFLOW_STEPS.indexOf(complaint.status);

  const handleReopen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reopenReason.trim().length < 5) {
      notify('Please provide a reason (at least 5 characters).', { variant: 'error' });
      return;
    }
    const ok = await confirm({
      title: 'Reopen this complaint?',
      message: `This will notify operations administrators that ${complaint.complaintCode} was not satisfactorily resolved.`,
      confirmLabel: 'Reopen Complaint',
    });
    if (!ok) return;

    setReopenLoading(true);
    try {
      const res = await api.reopenComplaint(complaint.id, reopenReason.trim());
      setComplaint(res.complaint);
      setAdminStatus(res.complaint.status);
      onUpdated(res.complaint);
      setReopenOpen(false);
      setReopenReason('');
      notify('Complaint reopened', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to reopen complaint.', {
        variant: 'error',
      });
    } finally {
      setReopenLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackLoading(true);
    try {
      const res = await api.submitFeedback(complaint.id, rating, feedbackComment.trim());
      setComplaint(res.complaint);
      onUpdated(res.complaint);
      notify('Thank you for your feedback!', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save feedback.', {
        variant: 'error',
      });
    } finally {
      setFeedbackLoading(false);
    }
  };

  const handleAdminSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminStatus === 'Rejected' && adminRejectionReason.trim().length < 5) {
      notify('Rejection requires a clear reason (min 5 characters).', { variant: 'error' });
      return;
    }
    setAdminSaving(true);
    try {
      const res = await api.adminUpdateComplaint(complaint.id, {
        status: adminStatus,
        priority: adminPriority,
        departmentId: adminDeptId || null,
        assignedStaff: adminStaff || null,
        internalNotes: adminInternalNotes,
        resolutionComment: adminResolutionComment,
        rejectionReason: adminRejectionReason,
        statusNote: adminStatusNote.trim(),
      });
      setComplaint(res.complaint);
      setAdminStatus(res.complaint.status);
      setAdminStatusNote('');
      onUpdated(res.complaint);
      notify('Complaint updated', {
        description: `${res.complaint.complaintCode} saved (${res.complaint.status}).`,
        variant: 'success',
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.', { variant: 'error' });
    } finally {
      setAdminSaving(false);
    }
  };

  const handleQuickStage = async (targetStatus: ComplaintStatus) => {
    if (user.role !== 'admin' || !complaint || adminSaving) return;
    if (complaint.status === targetStatus) return;

    let nextDeptId = adminDeptId || complaint.departmentId || '';
    let nextStaff = adminStaff || complaint.assignedStaff || '';
    if (
      !nextDeptId &&
      ['Assigned', 'In Progress', 'Resolved', 'Closed'].includes(targetStatus)
    ) {
      const matched =
        departments.find((d) => d.categoryFocus.includes(complaint.category)) ??
        departments[0];
      if (matched) {
        nextDeptId = matched.id;
        nextStaff = matched.leadName;
      }
    }

    const nextResolution =
      (targetStatus === 'Resolved' || targetStatus === 'Closed') &&
      !adminResolutionComment.trim() &&
      !complaint.resolutionComment
        ? 'Issue inspected, resolved, and verified by operations staff.'
        : adminResolutionComment;

    setAdminSaving(true);
    try {
      const res = await api.adminUpdateComplaint(complaint.id, {
        status: targetStatus,
        priority: adminPriority,
        departmentId: nextDeptId || null,
        assignedStaff: nextStaff || null,
        internalNotes: adminInternalNotes,
        resolutionComment: nextResolution,
        statusNote: `Workflow stage updated to ${targetStatus}.`,
      });
      setComplaint(res.complaint);
      setAdminStatus(res.complaint.status);
      setAdminDeptId(res.complaint.departmentId ?? '');
      setAdminStaff(res.complaint.assignedStaff ?? '');
      setAdminResolutionComment(res.complaint.resolutionComment ?? '');
      onUpdated(res.complaint);
      notify(`Status updated to ${res.complaint.status}`, {
        description: `${res.complaint.complaintCode} saved.`,
        variant: 'success',
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update stage.', {
        variant: 'error',
      });
    } finally {
      setAdminSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate(user.role === 'admin' ? 'admin-complaints' : 'my-complaints')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Complaints</span>
        </button>

        {user.role === 'user' &&
          (complaint.status === 'Resolved' || complaint.status === 'Closed') && (
            <button
              type="button"
              onClick={() => setReopenOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-orange-800 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reopen Complaint</span>
            </button>
          )}
      </div>

      {/* Header Summary Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="font-mono text-sm font-bold text-blue-700">
                {complaint.complaintCode}
              </span>
              <StatusTag status={complaint.status} />
              <PriorityTag priority={complaint.priority} />
              {overdue && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-md">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Overdue SLA
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{complaint.title}</h2>
            <p className="text-sm text-slate-600 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{complaint.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {complaint.location}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs shrink-0">
            <div>
              <div className="text-slate-500">Submitted</div>
              <div className="font-mono tabular-nums text-slate-900 font-medium mt-0.5">
                {formatDateTime(complaint.createdAt)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Target SLA</div>
              <div
                className={`font-mono tabular-nums font-medium mt-0.5 ${
                  overdue ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {formatDateTime(complaint.dueAt)}
              </div>
            </div>
          </div>
        </div>

        {/* Workflow Progress Bar */}
        {complaint.status !== 'Rejected' && (
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {user.role === 'admin'
                  ? 'Click any stage below to update this complaint status immediately:'
                  : 'Resolution workflow progress (updated by Operations Administrators)'}
              </span>
              {user.role === 'admin' && adminSaving && (
                <span className="font-medium text-blue-700">Updating stage...</span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              {WORKFLOW_STEPS.map((step, i) => {
                const completed = stepIndex >= i;
                const isCurrent = complaint.status === step;
                if (user.role === 'admin') {
                  return (
                    <button
                      key={step}
                      type="button"
                      disabled={adminSaving}
                      onClick={() => void handleQuickStage(step)}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer disabled:opacity-60 ${
                        isCurrent
                          ? 'bg-blue-700 text-white border-blue-700'
                          : completed
                            ? 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="font-mono mr-1.5">0{i + 1}</span>
                      {step}
                    </button>
                  );
                }
                return (
                  <div
                    key={step}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium ${
                      isCurrent
                        ? 'bg-blue-700 text-white border-blue-700'
                        : completed
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <span className="font-mono mr-1.5">0{i + 1}</span>
                    {step}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Reopen Form */}
      {reopenOpen && (
        <form
          onSubmit={handleReopen}
          className="bg-orange-50 border border-orange-200 rounded-xl p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-orange-950">Reopen Resolved Complaint</h3>
          <p className="text-xs text-orange-900">
            Explain what remains unresolved so operations can re-assign a technician immediately.
          </p>
          <textarea
            rows={3}
            required
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Describe why the issue still persists..."
            className="w-full px-3.5 py-2 text-sm bg-white border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setReopenOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={reopenLoading}
              className="px-4 py-2 text-xs font-semibold text-white bg-orange-700 rounded-lg hover:bg-orange-800 disabled:opacity-60 cursor-pointer"
            >
              {reopenLoading ? 'Reopening...' : 'Submit Reopen Request'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Description, Photos, Resolution, Timeline, Feedback */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Issue Description</h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {complaint.description}
            </p>

            {complaint.images.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-3">
                  <ImageIcon className="w-4 h-4 text-slate-400" />
                  <span>Attached Evidence ({complaint.images.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {complaint.images.map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setZoomedImage(src)}
                      className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer"
                    >
                      <img
                        src={src}
                        alt={`Complaint attachment ${i + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-150"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {complaint.resolutionComment && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Resolution Details</span>
              </div>
              <p className="text-sm text-emerald-900 mt-2 leading-relaxed">
                {complaint.resolutionComment}
              </p>
              {complaint.resolvedAt && (
                <p className="text-xs font-mono text-emerald-800 mt-2">
                  Resolved on {formatDateTime(complaint.resolvedAt)}
                </p>
              )}
            </div>
          )}

          {complaint.rejectionReason && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <div className="text-sm font-semibold text-red-950">Rejection Notice</div>
              <p className="text-sm text-red-900 mt-1.5 leading-relaxed">
                {complaint.rejectionReason}
              </p>
            </div>
          )}

          {/* Feedback & Rating */}
          {(complaint.status === 'Resolved' || complaint.status === 'Closed' || complaint.feedback) && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-3">
                Complainant Feedback & Rating
              </h3>

              {complaint.feedback ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= complaint.feedback!.rating
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                      <span className="ml-2 text-xs font-mono font-semibold text-slate-700">
                        {complaint.feedback.rating}/5
                      </span>
                    </div>
                    <span className="text-xs font-mono text-slate-500">
                      {formatDateTime(complaint.feedback.submittedAt)}
                    </span>
                  </div>
                  {complaint.feedback.comment && (
                    <p className="text-sm text-slate-700">{complaint.feedback.comment}</p>
                  )}
                </div>
              ) : user.id === complaint.userId ? (
                <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-2">
                      Rate the resolution quality
                    </label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRating(n)}
                          className="p-1.5 rounded-md hover:bg-slate-100 cursor-pointer"
                          aria-label={`Rate ${n} stars`}
                        >
                          <Star
                            className={`w-6 h-6 ${
                              n <= rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-sm font-mono font-semibold text-slate-700">
                        {rating}/5
                      </span>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="fb-comment" className="block text-xs font-medium text-slate-600 mb-1.5">
                      Comments (optional)
                    </label>
                    <textarea
                      id="fb-comment"
                      rows={3}
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Share how fast and effective the repair was..."
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={feedbackLoading}
                    className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                  >
                    {feedbackLoading ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-slate-500">
                  Awaiting complainant feedback after resolution.
                </p>
              )}
            </div>
          )}

          {/* Status History Timeline */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-5 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>Audit & Status Timeline</span>
            </h3>
            <ol className="space-y-4">
              {complaint.history.map((entry, idx) => (
                <li key={entry.id} className="flex gap-3.5">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-700 mt-1.5" />
                    {idx < complaint.history.length - 1 && (
                      <div className="w-px flex-1 bg-slate-200 my-1" />
                    )}
                  </div>
                  <div className="flex-1 pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {entry.previousStatus
                          ? `${entry.previousStatus} → ${entry.newStatus}`
                          : entry.newStatus}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {formatDateTime(entry.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-0.5">{entry.note}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      By {entry.updatedBy} ({entry.updatedByRole})
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Right Column: Complainant Details, Department Assignment, Admin Action Console */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-slate-500" />
              <span>Complainant & Routing</span>
            </h3>
            <dl className="grid grid-cols-1 gap-3 text-sm border-t border-slate-100 pt-4">
              <div>
                <dt className="text-xs text-slate-500">Reported By</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{complaint.userName}</dd>
                <dd className="text-xs text-slate-500">{complaint.userEmail}</dd>
                {complaint.userPhone && (
                  <dd className="text-xs font-mono text-slate-500 mt-0.5">{complaint.userPhone}</dd>
                )}
              </div>
              <div className="pt-2 border-t border-slate-100">
                <dt className="text-xs text-slate-500">Assigned Department</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {complaint.departmentName ?? 'Unassigned (Pending Operations Triage)'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Assigned Staff</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {complaint.assignedStaff ?? 'Unassigned'}
                </dd>
              </div>
            </dl>

            {user.role === 'user' && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Stage transitions (<span className="font-medium text-slate-800">Under Review</span>,{' '}
                  <span className="font-medium text-slate-800">Assigned</span>,{' '}
                  <span className="font-medium text-slate-800">In Progress</span>,{' '}
                  <span className="font-medium text-slate-800">Resolved</span>, and{' '}
                  <span className="font-medium text-slate-800">Closed</span>) are updated by Operations
                  Administrators.
                </p>
                {user.email === 'user@smartcomplaint.com' && onSwitchToAdmin && (
                  <button
                    type="button"
                    onClick={() => onSwitchToAdmin(complaint.id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Switch to Demo Admin to Process Ticket</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {user.role === 'admin' && (
            <form
              onSubmit={handleAdminSave}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="pb-3 border-b border-slate-200">
                <h3 className="text-base font-semibold text-slate-900">
                  Admin Workflow & Assignment
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Assign specialist department, update status, and record resolution remarks.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Workflow Status
                  </label>
                  <select
                    value={adminStatus}
                    onChange={(e) => setAdminStatus(e.target.value as ComplaintStatus)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={adminPriority}
                    onChange={(e) => setAdminPriority(e.target.value as ComplaintPriority)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {COMPLAINT_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assign Department
                </label>
                <select
                  value={adminDeptId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setAdminDeptId(nextId);
                    const dept = departments.find((d) => d.id === nextId);
                    if (dept) {
                      setAdminStaff(dept.leadName);
                      if (adminStatus === 'Submitted' || adminStatus === 'Under Review') {
                        setAdminStatus('Assigned');
                      }
                    } else {
                      setAdminStaff('');
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (SLA {d.slaHours}h)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Staff Member
                </label>
                {staffSuggestions.length > 0 ? (
                  <select
                    value={adminStaff}
                    onChange={(e) => setAdminStaff(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="">Select staff member</option>
                    {staffSuggestions.map((member) => (
                      <option key={member} value={member}>
                        {member}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={adminStaff}
                    onChange={(e) => setAdminStaff(e.target.value)}
                    placeholder="Enter staff member name"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                )}
              </div>

              {adminStatus === 'Rejected' && (
                <div>
                  <label className="block text-xs font-medium text-red-700 mb-1">
                    Rejection Reason *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={adminRejectionReason}
                    onChange={(e) => setAdminRejectionReason(e.target.value)}
                    placeholder="State clearly why this ticket is rejected..."
                    className="w-full px-3 py-2 text-sm bg-red-50/40 border border-red-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resolution Comment (visible to user)
                </label>
                <textarea
                  rows={3}
                  value={adminResolutionComment}
                  onChange={(e) => setAdminResolutionComment(e.target.value)}
                  placeholder="Summarize corrective work completed..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Internal Admin Notes (hidden from user)
                </label>
                <textarea
                  rows={2}
                  value={adminInternalNotes}
                  onChange={(e) => setAdminInternalNotes(e.target.value)}
                  placeholder="Internal dispatch or vendor notes..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Timeline Update Note (optional)
                </label>
                <input
                  type="text"
                  value={adminStatusNote}
                  onChange={(e) => setAdminStatusNote(e.target.value)}
                  placeholder="Custom remark for this status update"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={adminSaving}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {adminSaving ? 'Saving Changes...' : 'Save Workflow Update'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Image Lightbox */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            className="absolute top-4 right-4 p-2 text-white bg-slate-900/70 rounded-full hover:bg-slate-900 cursor-pointer"
            aria-label="Close image preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomedImage}
            alt="Full size complaint evidence"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
