import { Download } from 'lucide-react';
import { api } from '../lib/api';
import { useFeedback } from '../components/FeedbackUI';
import type { DashboardAnalytics } from '../types/domain';
import {
  CategoryVolumeChart,
  DepartmentAnalyticsChart,
  StatusDistributionChart,
} from '../components/AnalyticsCharts';

interface AdminReportsPageProps {
  analytics: DashboardAnalytics | null;
}

export function AdminReportsPage({ analytics }: AdminReportsPageProps) {
  const { notify } = useFeedback();

  const handleDownloadCsv = async () => {
    try {
      await api.downloadCsvReport();
      notify('Full CSV complaint report downloaded', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export report.', {
        variant: 'error',
      });
    }
  };

  if (!analytics) {
    return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  const resolutionRate =
    analytics.total > 0 ? Math.round((analytics.resolved / analytics.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Reports & Executive Analytics</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Comprehensive SLA compliance, category demand, and downloadable CSV audit logs
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export Full CSV Report</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Resolution Rate</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {resolutionRate}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {analytics.resolved} of {analytics.total} tickets resolved
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Avg Turnaround Time</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.avgResolutionHours} hrs
          </div>
          <div className="text-xs text-slate-500 mt-1">Submission to resolution</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Overdue SLA Tickets</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-700">
            {analytics.overdue}
          </div>
          <div className="text-xs text-slate-500 mt-1">Open past target deadline</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Citizen CSAT Score</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.averageRating > 0 ? `${analytics.averageRating} / 5` : '—'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            From {analytics.feedbackCount} rated tickets
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusDistributionChart analytics={analytics} />
        <DepartmentAnalyticsChart analytics={analytics} />
      </div>

      <CategoryVolumeChart analytics={analytics} />

      {/* Department SLA Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Department Performance Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Department</th>
                <th className="py-3 px-4 text-right">Total Assigned</th>
                <th className="py-3 px-4 text-right">Resolved</th>
                <th className="py-3 px-4 text-right">Pending</th>
                <th className="py-3 px-6 text-right">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {analytics.byDepartment.map((d) => (
                <tr key={d.departmentId}>
                  <td className="py-3 px-6 font-medium text-slate-900">{d.departmentName}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {d.total}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {d.resolved}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-700">
                    {d.pending}
                  </td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-red-700">
                    {d.overdue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
