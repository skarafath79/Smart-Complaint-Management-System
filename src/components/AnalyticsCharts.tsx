import { useState } from 'react';
import type { ComplaintStatus, DashboardAnalytics } from '../types/domain';

const STATUS_COLORS: Record<ComplaintStatus, string> = {
  Submitted: '#64748b',
  'Under Review': '#d97706',
  Assigned: '#2563eb',
  'In Progress': '#4f46e5',
  Resolved: '#16a34a',
  Closed: '#0f766e',
  Rejected: '#dc2626',
  Reopened: '#ea580c',
};

export function StatusDistributionChart({ analytics }: { analytics: DashboardAnalytics }) {
  const [hovered, setHovered] = useState<ComplaintStatus | null>(null);
  const nonZero = analytics.byStatus.filter((s) => s.count > 0);
  const total = Math.max(1, analytics.total);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const segments = nonZero.map((item) => {
    const pct = item.count / total;
    const strokeLength = pct * circumference;
    const offset = -cumulative * circumference;
    cumulative += pct;
    return {
      ...item,
      pct,
      strokeLength,
      offset,
      color: STATUS_COLORS[item.status] ?? '#2563eb',
    };
  });

  const activeItem = hovered ? segments.find((s) => s.status === hovered) : null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Status Distribution</h3>
          <p className="text-xs text-slate-500 mt-0.5">Live breakdown across workflow stages</p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {analytics.total} total
        </span>
      </div>

      {analytics.total === 0 ? (
        <div className="h-48 flex items-center justify-center text-sm text-slate-500">
          No complaints recorded yet.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-40 h-40 shrink-0">
            <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90" role="img" aria-label="Complaint status distribution chart">
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="22"
              />
              {segments.map((seg) => (
                <circle
                  key={seg.status}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={hovered === seg.status ? 26 : 22}
                  strokeDasharray={`${seg.strokeLength} ${circumference}`}
                  strokeDashoffset={seg.offset}
                  className="transition-all duration-150 cursor-pointer"
                  onMouseEnter={() => setHovered(seg.status)}
                  onMouseLeave={() => setHovered(null)}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {activeItem ? activeItem.count : analytics.total}
              </span>
              <span className="text-[11px] font-medium text-slate-500 truncate max-w-full">
                {activeItem ? activeItem.status : 'All Tickets'}
              </span>
            </div>
          </div>

          <div className="flex-1 w-full grid grid-cols-1 gap-2">
            {analytics.byStatus.map((item) => {
              const pct = Math.round((item.count / total) * 100);
              const color = STATUS_COLORS[item.status];
              return (
                <button
                  key={item.status}
                  type="button"
                  onMouseEnter={() => setHovered(item.status)}
                  onMouseLeave={() => setHovered(null)}
                  className={`flex items-center justify-between text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                    hovered === item.status ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2 text-slate-700 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span>{item.status}</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {item.count} <span className="text-slate-400">({pct}%)</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function DepartmentAnalyticsChart({ analytics }: { analytics: DashboardAnalytics }) {
  const maxTotal = Math.max(1, ...analytics.byDepartment.map((d) => d.total));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Department Workload</h3>
          <p className="text-xs text-slate-500 mt-0.5">Assigned volume vs resolved tickets by team</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" aria-hidden="true" />
            Resolved
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" aria-hidden="true" />
            Active
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {analytics.byDepartment.map((dept) => {
          const resolvedWidth = (dept.resolved / maxTotal) * 100;
          const pendingWidth = (dept.pending / maxTotal) * 100;
          return (
            <div key={dept.departmentId} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-medium text-slate-800 truncate">{dept.departmentName}</span>
                <span className="font-mono tabular-nums text-slate-500 shrink-0">
                  {dept.resolved}/{dept.total} resolved
                  {dept.overdue > 0 ? (
                    <span className="text-red-600 ml-2">· {dept.overdue} overdue</span>
                  ) : null}
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                {dept.resolved > 0 && (
                  <div
                    className="h-full bg-emerald-600 transition-all duration-200"
                    style={{ width: `${resolvedWidth}%` }}
                    title={`Resolved: ${dept.resolved}`}
                  />
                )}
                {dept.pending > 0 && (
                  <div
                    className="h-full bg-blue-600 transition-all duration-200"
                    style={{ width: `${pendingWidth}%` }}
                    title={`Active: ${dept.pending}`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryVolumeChart({ analytics }: { analytics: DashboardAnalytics }) {
  const maxCount = Math.max(1, ...analytics.byCategory.map((c) => c.count));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Complaints by Category</h3>
          <p className="text-xs text-slate-500 mt-0.5">Distribution across all 8 civic and campus categories</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
        {analytics.byCategory.map((item) => {
          const width = (item.count / maxCount) * 100;
          return (
            <div key={item.category} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 truncate">{item.category}</span>
                <span className="font-mono tabular-nums text-slate-600">{item.count}</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-200"
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
