import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Search } from 'lucide-react';
import { api } from '../lib/api';
import type { PublicTrackedComplaint, PublicUser } from '../types/domain';
import { formatDateTime, PriorityTag, StatusTag } from '../components/StatusBadge';
import { PublicHeader } from './LandingPage';
import type { AppRoute } from './LandingPage';

interface PublicTrackerPageProps {
  user: PublicUser | null;
  initialCode?: string;
  onNavigate: (route: AppRoute, param?: string) => void;
}

const SAMPLE_CODES = ['CMP-2026-0001', 'CMP-2026-0002', 'CMP-2026-0003', 'CMP-2026-0006'];

export function PublicTrackerPage({ user, initialCode, onNavigate }: PublicTrackerPageProps) {
  const [code, setCode] = useState(initialCode || 'CMP-2026-0001');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [complaint, setComplaint] = useState<PublicTrackedComplaint | null>(null);

  const performLookup = async (targetCode: string) => {
    const clean = targetCode.trim();
    if (!clean) {
      setError('Please enter a Complaint ID.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.trackByCode(clean);
      setComplaint(res.complaint);
    } catch (err) {
      setComplaint(null);
      setError(err instanceof Error ? err.message : 'Complaint not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void performLookup(initialCode || 'CMP-2026-0001');
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(code);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader user={user} activeRoute="track" onNavigate={onNavigate} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Public Complaint Tracker
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Look up real-time status, assigned department, and full transition history using any
            Complaint ID.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter tracking ID (e.g. CMP-2026-0001)"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {loading ? 'Looking up...' : 'Track Complaint'}
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Quick examples:</span>
            {SAMPLE_CODES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setCode(sample);
                  void performLookup(sample);
                }}
                className="font-mono text-blue-700 hover:underline cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-6 p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          {complaint && (
            <div className="mt-8 pt-6 border-t border-slate-200 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <span className="font-mono text-sm font-semibold text-blue-700">
                      {complaint.complaintCode}
                    </span>
                    <StatusTag status={complaint.status} />
                    <PriorityTag priority={complaint.priority} />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{complaint.title}</h2>
                  <p className="text-sm text-slate-600 mt-1">
                    {complaint.category} · {complaint.location}
                  </p>
                </div>

                {user && (
                  <button
                    type="button"
                    onClick={() => onNavigate('complaint-detail', complaint.complaintCode)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Full Record</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Assigned Department</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {complaint.departmentName ?? 'Pending Triage'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Assigned Staff</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {complaint.assignedStaff ?? 'Not yet assigned'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Submitted / Target SLA</div>
                  <div className="font-mono text-xs text-slate-900 mt-1 tabular-nums">
                    {formatDateTime(complaint.createdAt)}
                  </div>
                </div>
              </div>

              {complaint.resolutionComment && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>Resolution Summary</span>
                  </div>
                  <p className="text-sm text-emerald-900/90 mt-1.5 leading-relaxed">
                    {complaint.resolutionComment}
                  </p>
                </div>
              )}

              {complaint.rejectionReason && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="text-sm font-semibold text-red-900">Rejection Reason</div>
                  <p className="text-sm text-red-900/90 mt-1 leading-relaxed">
                    {complaint.rejectionReason}
                  </p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-500" />
                  <span>Status Timeline</span>
                </h3>
                <ol className="space-y-4">
                  {complaint.history.map((entry, idx) => (
                    <li key={entry.id} className="flex gap-3.5">
                      <div className="flex flex-col items-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-600 mt-1.5" />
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
                          Updated by {entry.updatedBy} ({entry.updatedByRole})
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
