import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Inbox,
  Timer,
} from 'lucide-react';
import type { Complaint, DashboardAnalytics } from '../types/domain';
import type { AppRoute } from './LandingPage';
import {
  DepartmentAnalyticsChart,
  StatusDistributionChart,
} from '../components/AnalyticsCharts';
import {
  formatShortDate,
  isComplaintOverdue,
  PriorityTag,
  StatusTag,
} from '../components/StatusBadge';
import { api } from '../lib/api';
import { useFeedback } from '../components/FeedbackUI';

interface AdminDashboardPageProps {
  analytics: DashboardAnalytics | null;
  complaints: Complaint[];
  loading: boolean;
  onNavigate: (route: AppRoute, param?: string) => void;
}

export function AdminDashboardPage({
  analytics,
  complaints,
  loading,
  onNavigate,
}: AdminDashboardPageProps) {
  const { notify } = useFeedback();

  const overdueList = complaints.filter((c) => isComplaintOverdue(c));

  const handleExport = async () => {
    try {
      await api.downloadCsvReport();
      notify('CSV report downloaded', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed.', { variant: 'error' });
    }
  };

  if (loading || !analytics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Operations Overview</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time ticket volume, SLA adherence, and department throughput
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin-complaints')}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            Manage Queue
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total</span>
            <Inbox className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.total}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.pending}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>In Progress</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.inProgress}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.resolved}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Urgent Active</span>
            <Flame className="w-4 h-4 text-red-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-700">
            {analytics.urgent}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Avg Resolution</span>
            <Timer className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.avgResolutionHours}h
          </div>
        </div>
      </div>

      {/* Overdue Alert Strip */}
      {overdueList.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-700" />
              <h3 className="text-sm font-semibold text-red-950">
                Overdue Complaints Requiring Escalation ({overdueList.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin-complaints', 'overdue')}
              className="text-xs font-semibold text-red-800 hover:underline cursor-pointer"
            >
              Filter overdue queue
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {overdueList.slice(0, 4).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onNavigate('complaint-detail', c.id)}
                className="flex items-center justify-between gap-3 p-3 bg-white border border-red-200 rounded-lg text-left hover:border-red-300 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-red-700">
                      {c.complaintCode}
                    </span>
                    <span className="text-xs text-slate-500">{c.priority}</span>
                  </div>
                  <div className="text-sm font-medium text-slate-900 truncate mt-0.5">
                    {c.title}
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-700 shrink-0">Review</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusDistributionChart analytics={analytics} />
        <DepartmentAnalyticsChart analytics={analytics} />
      </div>

      {/* Recent Complaints Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Recent Submissions</h3>
            <p className="text-xs text-slate-500">Latest incoming issues across all users</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin-complaints')}
            className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            View all complaints
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">ID</th>
                <th className="py-3 px-4">Title & Complainant</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {complaints.slice(0, 6).map((c) => {
                const overdue = isComplaintOverdue(c);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                      {c.complaintCode}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-medium text-slate-900 truncate">{c.title}</div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {c.userName} · {c.category}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      {c.departmentName ?? 'Unassigned'}
                    </td>
                    <td className="py-3.5 px-4">
                      <PriorityTag priority={c.priority} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <StatusTag status={c.status} />
                        {overdue && (
                          <span className="text-[11px] font-semibold text-red-700">Overdue</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatShortDate(c.createdAt)}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate('complaint-detail', c.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 whitespace-nowrap cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
