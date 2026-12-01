import React, { useEffect, useState } from 'react';
import { Building2, Edit3, Plus, Trash2, Users } from 'lucide-react';
import { api } from '../lib/api';
import type { AdminUserRow } from '../lib/api';
import { useFeedback } from '../components/FeedbackUI';
import type { ComplaintCategory, Department, PublicUser } from '../types/domain';
import { COMPLAINT_CATEGORIES } from '../types/domain';
import { formatShortDate } from '../components/StatusBadge';

interface AdminDepartmentsUsersPageProps {
  currentUser: PublicUser;
  departments: Department[];
  onDepartmentsChanged: (departments: Department[]) => void;
}

export function AdminDepartmentsUsersPage({
  currentUser,
  departments,
  onDepartmentsChanged,
}: AdminDepartmentsUsersPageProps) {
  const { notify, confirm } = useFeedback();
  const [tab, setTab] = useState<'departments' | 'users'>('departments');
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Department Modal Form
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [staffCsv, setStaffCsv] = useState('');
  const [slaHours, setSlaHours] = useState(24);
  const [focusCategories, setFocusCategories] = useState<ComplaintCategory[]>(['Other']);
  const [savingDept, setSavingDept] = useState(false);

  useEffect(() => {
    setLoadingUsers(true);
    api
      .listAdminUsers()
      .then((res) => setUsers(res.users))
      .catch((err) => {
        notify(err instanceof Error ? err.message : 'Unable to load users.', {
          variant: 'error',
        });
      })
      .finally(() => setLoadingUsers(false));
  }, [notify]);

  const openCreateDept = () => {
    setEditingDept(null);
    setDeptName('');
    setLeadName('');
    setLeadEmail('');
    setStaffCsv('');
    setSlaHours(24);
    setFocusCategories(['Other']);
    setDeptModalOpen(true);
  };

  const openEditDept = (d: Department) => {
    setEditingDept(d);
    setDeptName(d.name);
    setLeadName(d.leadName);
    setLeadEmail(d.leadEmail);
    setStaffCsv(d.staff.join(', '));
    setSlaHours(d.slaHours);
    setFocusCategories(d.categoryFocus);
    setDeptModalOpen(true);
  };

  const toggleCategory = (cat: ComplaintCategory) => {
    setFocusCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deptName.trim().length < 2 || leadName.trim().length < 2) {
      notify('Department name and lead name are required.', { variant: 'error' });
      return;
    }
    const staffList = staffCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSavingDept(true);
    try {
      if (editingDept) {
        const res = await api.updateDepartment(editingDept.id, {
          name: deptName.trim(),
          leadName: leadName.trim(),
          leadEmail: leadEmail.trim(),
          staff: staffList,
          slaHours,
          categoryFocus: focusCategories.length > 0 ? focusCategories : ['Other'],
        });
        onDepartmentsChanged(
          departments.map((d) => (d.id === editingDept.id ? res.department : d))
        );
        notify('Department updated', { variant: 'success' });
      } else {
        const res = await api.createDepartment({
          name: deptName.trim(),
          leadName: leadName.trim(),
          leadEmail: leadEmail.trim(),
          staff: staffList,
          slaHours,
          categoryFocus: focusCategories.length > 0 ? focusCategories : ['Other'],
        });
        onDepartmentsChanged([...departments, res.department]);
        notify('Department created', { variant: 'success' });
      }
      setDeptModalOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save department.', {
        variant: 'error',
      });
    } finally {
      setSavingDept(false);
    }
  };

  const handleDeleteDept = async (d: Department) => {
    const ok = await confirm({
      title: `Delete ${d.name}?`,
      message: 'Complaints currently assigned to this department will become unassigned.',
      confirmLabel: 'Delete Department',
      destructive: true,
    });
    if (!ok) return;

    try {
      await api.deleteDepartment(d.id);
      onDepartmentsChanged(departments.filter((item) => item.id !== d.id));
      notify('Department removed', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete department.', {
        variant: 'error',
      });
    }
  };

  const handleToggleUserActive = async (target: AdminUserRow) => {
    const ok = await confirm({
      title: `${target.active ? 'Deactivate' : 'Reactivate'} ${target.name}?`,
      message: target.active
        ? 'Deactivated users cannot sign in until reactivated.'
        : 'This user will regain access to the portal.',
      confirmLabel: target.active ? 'Deactivate' : 'Activate',
      destructive: target.active,
    });
    if (!ok) return;

    try {
      const res = await api.updateAdminUser(target.id, { active: !target.active });
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, active: res.user.active } : u))
      );
      notify(`Account ${res.user.active ? 'activated' : 'deactivated'}`, { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update user.', {
        variant: 'error',
      });
    }
  };

  const handleToggleUserRole = async (target: AdminUserRow) => {
    const nextRole = target.role === 'admin' ? 'user' : 'admin';
    const ok = await confirm({
      title: `Change role for ${target.name}?`,
      message: `Switch role from ${target.role} to ${nextRole}.`,
      confirmLabel: 'Update Role',
    });
    if (!ok) return;

    try {
      const res = await api.updateAdminUser(target.id, { role: nextRole });
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, role: res.user.role } : u))
      );
      notify('User role updated', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update role.', {
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('departments')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'departments' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Departments & Staff ({departments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Registered Users ({users.length})</span>
          </button>
        </div>

        {tab === 'departments' && (
          <button
            type="button"
            onClick={openCreateDept}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Department</span>
          </button>
        )}
      </div>

      {tab === 'departments' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {departments.map((d) => (
            <div key={d.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{d.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lead: <span className="font-medium text-slate-700">{d.leadName}</span> · SLA{' '}
                      <span className="font-mono">{d.slaHours}h</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditDept(d)}
                      className="p-1.5 text-slate-500 hover:text-blue-700 rounded-md hover:bg-blue-50 cursor-pointer"
                      aria-label={`Edit ${d.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDept(d)}
                      className="p-1.5 text-slate-500 hover:text-red-700 rounded-md hover:bg-red-50 cursor-pointer"
                      aria-label={`Delete ${d.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <div>
                    <span className="text-slate-500">Category Focus: </span>
                    <span className="text-slate-800 font-medium">{d.categoryFocus.join(', ')}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Staff Roster ({d.staff.length}): </span>
                    <span className="text-slate-800">{d.staff.join(', ')}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loadingUsers ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Name & Email</th>
                    <th className="py-3 px-4">Organization</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Tickets</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Joined</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-slate-900">{u.name}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">{u.organization}</td>
                      <td className="py-3.5 px-4 text-xs font-semibold capitalize text-slate-800">
                        {u.role}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-700">
                        {u.complaintCount}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span className={u.active ? 'text-emerald-700' : 'text-red-700'}>
                          {u.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500">
                        {formatShortDate(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {u.id === currentUser.id ? (
                          <span className="text-xs text-slate-400">Current session</span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleUserRole(u)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                            >
                              {u.role === 'admin' ? 'Make User' : 'Make Admin'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleUserActive(u)}
                              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                                u.active
                                  ? 'text-red-700 bg-red-50 border-red-200 hover:bg-red-100'
                                  : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                              }`}
                            >
                              {u.active ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Department Modal */}
      {deptModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveDept}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-semibold text-slate-900">
              {editingDept ? 'Edit Department' : 'Add New Department'}
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Department Name *
              </label>
              <input
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="e.g. HVAC & Mechanical Systems"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Department Lead *
                </label>
                <input
                  type="text"
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Lead full name"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target SLA (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={slaHours}
                  onChange={(e) => setSlaHours(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lead Email</label>
              <input
                type="email"
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                placeholder="lead@smartcomplaint.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Staff Members (comma-separated)
              </label>
              <input
                type="text"
                value={staffCsv}
                onChange={(e) => setStaffCsv(e.target.value)}
                placeholder="Ramesh Nair, Vikram Das, Prakash Rao"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Category Focus
              </label>
              <div className="flex flex-wrap gap-1.5">
                {COMPLAINT_CATEGORIES.map((cat) => {
                  const selected = focusCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDeptModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDept}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {savingDept ? 'Saving...' : 'Save Department'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
