import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, FilePlus2, Inbox, Search, Star } from 'lucide-react';
import type { Complaint, PublicUser } from '../types/domain';
import type { AppRoute } from './LandingPage';
import { formatShortDate, PriorityTag, StatusTag } from '../components/StatusBadge';

interface UserDashboardPageProps {
  user: PublicUser;
  complaints: Complaint[];
  loading: boolean;
  onNavigate: (route: AppRoute, param?: string) => void;
}

export function UserDashboardPage({
  user,
  complaints,
  loading,
  onNavigate,
}: UserDashboardPageProps) {
  const [searchId, setSearchId] = useState('');

  const total = complaints.length;
  const pending = complaints.filter((c) =>
    ['Submitted', 'Under Review', 'Assigned', 'Reopened'].includes(c.status)
  ).length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) =>
    ['Resolved', 'Closed'].includes(c.status)
  ).length;

  const awaitingFeedback = complaints.filter(
    (c) => (c.status === 'Resolved' || c.status === 'Closed') && !c.feedback
  );

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    onNavigate('track', searchId.trim());
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Welcome back, {user.name}</h2>
          <p className="text-sm text-slate-600 mt-1">
            Submit facility or civic complaints, track assigned departments, and review resolutions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('my-complaints')}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            View All Tickets
          </button>
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Submit New Complaint</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Complaints</span>
            <Inbox className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {total}
          </div>
          <div className="text-xs text-slate-500 mt-1">Submitted by your account</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Review / Queue</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {pending}
          </div>
          <div className="text-xs text-slate-500 mt-1">Awaiting field action</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>In Progress</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {inProgress}
          </div>
          <div className="text-xs text-slate-500 mt-1">Active technician work</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Resolved & Closed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {resolved}
          </div>
          <div className="text-xs text-slate-500 mt-1">Completed resolutions</div>
        </div>
      </div>

      {/* Quick Track + Feedback Prompt */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">Quick Complaint Tracking</h3>
          <p className="text-xs text-slate-500 mt-1">
            Look up the live status timeline for any Complaint ID.
          </p>
          <form onSubmit={handleTrackSearch} className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="e.g. CMP-2026-0001"
                className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Track Status
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Star className="w-4 h-4 text-amber-500" />
              <span>Feedback Requests</span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {awaitingFeedback.length > 0
                ? `You have ${awaitingFeedback.length} resolved complaint${awaitingFeedback.length > 1 ? 's' : ''} ready for your quality rating or reopening if incomplete.`
                : 'All resolved complaints have been rated. Thank you for helping teams improve SLA quality.'}
            </p>
          </div>
          {awaitingFeedback.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('complaint-detail', awaitingFeedback[0].id)}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              <span>Rate {awaitingFeedback[0].complaintCode}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Recent Complaints Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Recent Complaints</h3>
            <p className="text-xs text-slate-500">Latest tickets submitted under your profile</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('my-complaints')}
            className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            See all ({total})
          </button>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No complaints submitted yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Log your first issue to receive a unique tracking ID and live status updates.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('submit')}
              className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              Submit First Complaint
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Tracking ID</th>
                  <th className="py-3 px-4">Issue & Location</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {complaints.slice(0, 6).map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                      {c.complaintCode}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-medium text-slate-900 truncate">{c.title}</div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {c.category} · {c.location}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <PriorityTag priority={c.priority} />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusTag status={c.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatShortDate(c.createdAt)}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate('complaint-detail', c.id)}
                        className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
