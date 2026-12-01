import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
} from 'lucide-react';
import { api } from '../lib/api';
import { useFeedback } from '../components/FeedbackUI';
import type { Complaint, Department } from '../types/domain';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../types/domain';
import type { AppRoute } from './LandingPage';
import {
  formatShortDate,
  isComplaintOverdue,
  PriorityTag,
  StatusTag,
} from '../components/StatusBadge';

interface AdminComplaintsPageProps {
  complaints: Complaint[];
  departments: Department[];
  initialOverdueOnly?: boolean;
  onUpdated: (complaint: Complaint) => void;
  onNavigate: (route: AppRoute, param?: string) => void;
}

const PAGE_SIZE = 8;

export function AdminComplaintsPage({
  complaints,
  departments,
  initialOverdueOnly,
  onUpdated,
  onNavigate,
}: AdminComplaintsPageProps) {
  const { notify } = useFeedback();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState('All');
  const [category, setCategory] = useState('All');
  const [departmentId, setDepartmentId] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(Boolean(initialOverdueOnly));
  const [page, setPage] = useState(1);

  const [quickAssignId, setQuickAssignId] = useState<string | null>(null);
  const [quickDeptId, setQuickDeptId] = useState('');
  const [quickStaff, setQuickStaff] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (q) {
        const hay = `${c.complaintCode} ${c.title} ${c.userName} ${c.userEmail} ${c.category} ${c.location} ${c.departmentName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (status !== 'All' && c.status !== status) return false;
      if (priority !== 'All' && c.priority !== priority) return false;
      if (category !== 'All' && c.category !== category) return false;
      if (departmentId !== 'All') {
        if (departmentId === 'unassigned' && c.departmentId !== null) return false;
        if (departmentId !== 'unassigned' && c.departmentId !== departmentId) return false;
      }
      if (overdueOnly && !isComplaintOverdue(c)) return false;
      if (fromDate) {
        const fromMs = new Date(`${fromDate}T00:00:00.000Z`).getTime();
        if (!Number.isNaN(fromMs) && new Date(c.createdAt).getTime() < fromMs) return false;
      }
      if (toDate) {
        const toMs = new Date(`${toDate}T23:59:59.999Z`).getTime();
        if (!Number.isNaN(toMs) && new Date(c.createdAt).getTime() > toMs) return false;
      }
      return true;
    });
  }, [complaints, search, status, priority, category, departmentId, overdueOnly, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExportFiltered = async () => {
    try {
      await api.downloadCsvReport({
        q: search,
        status,
        priority,
        category,
        departmentId,
        overdue: overdueOnly,
        fromDate,
        toDate,
      });
      notify('Filtered CSV exported', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed.', { variant: 'error' });
    }
  };

  const openQuickAssign = (c: Complaint) => {
    setQuickAssignId(c.id);
    setQuickDeptId(c.departmentId ?? '');
    setQuickStaff(c.assignedStaff ?? '');
  };

  const handleQuickAssignSave = async () => {
    if (!quickAssignId) return;
    setQuickSaving(true);
    try {
      const res = await api.adminUpdateComplaint(quickAssignId, {
        departmentId: quickDeptId || null,
        assignedStaff: quickStaff || null,
      });
      onUpdated(res.complaint);
      setQuickAssignId(null);
      notify('Assignment saved', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Assignment failed.', { variant: 'error' });
    } finally {
      setQuickSaving(false);
    }
  };

  const selectedQuickDept = departments.find((d) => d.id === quickDeptId);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">All Complaints Queue</h2>
            <p className="text-xs text-slate-500">
              Showing {filtered.length} of {complaints.length} complaints across all users
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setOverdueOnly((v) => !v);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                overdueOnly
                  ? 'bg-red-50 text-red-800 border-red-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Overdue Only</span>
            </button>
            <button
              type="button"
              onClick={handleExportFiltered}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, user, category, location..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by priority"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Priorities</option>
            {COMPLAINT_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by department"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Departments</option>
            <option value="unassigned">Unassigned Only</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {paginated.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-slate-900">No complaints match your filters</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatus('All');
                setPriority('All');
                setCategory('All');
                setDepartmentId('All');
                setFromDate('');
                setToDate('');
                setOverdueOnly(false);
                setPage(1);
              }}
              className="mt-3 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Complaint ID</th>
                    <th className="py-3 px-4">Issue & Reporter</th>
                    <th className="py-3 px-4">Department / Staff</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginated.map((c) => {
                    const overdue = isComplaintOverdue(c);
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-6 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                          {c.complaintCode}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-medium text-slate-900 truncate">{c.title}</div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {c.userName} · {c.category} · {c.location}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <div className="font-medium text-slate-800">
                            {c.departmentName ?? 'Unassigned'}
                          </div>
                          {c.assignedStaff && (
                            <div className="text-slate-500">{c.assignedStaff}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <PriorityTag priority={c.priority} />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col items-start gap-1">
                            <StatusTag status={c.status} />
                            {overdue && (
                              <span className="text-[11px] font-semibold text-red-700">
                                Past SLA
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {formatShortDate(c.createdAt)}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openQuickAssign(c)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                            >
                              Assign
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate('complaint-detail', c.id)}
                              className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 whitespace-nowrap cursor-pointer"
                            >
                              Manage
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-6 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span className="font-mono tabular-nums">
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Quick Assign Modal */}
      {quickAssignId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Quick Department Assignment</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select
                value={quickDeptId}
                onChange={(e) => {
                  const id = e.target.value;
                  setQuickDeptId(id);
                  const d = departments.find((item) => item.id === id);
                  setQuickStaff(d?.leadName ?? '');
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Staff Member
              </label>
              {selectedQuickDept && selectedQuickDept.staff.length > 0 ? (
                <select
                  value={quickStaff}
                  onChange={(e) => setQuickStaff(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Select staff</option>
                  {selectedQuickDept.staff.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={quickStaff}
                  onChange={(e) => setQuickStaff(e.target.value)}
                  placeholder="Enter staff name"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickAssignId(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={quickSaving}
                onClick={handleQuickAssignSave}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {quickSaving ? 'Assigning...' : 'Save Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
