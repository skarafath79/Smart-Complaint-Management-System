import type {
  AppNotification,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  DashboardAnalytics,
  Department,
  PublicTrackedComplaint,
  PublicUser,
  UserRole,
} from '../types/domain';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }

  return data as T;
}

export interface AdminUserRow extends PublicUser {
  complaintCount: number;
}

export const api = {
  // Auth
  async getMe(): Promise<{ user: PublicUser | null; token?: string }> {
    const data = await request<{ user: PublicUser | null; token?: string }>('/api/auth/me');
    if (data.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  async login(email: string, password: string): Promise<{ user: PublicUser; token: string }> {
    const data = await request<{ user: PublicUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    return data;
  },

  async register(payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    organization: string;
  }): Promise<{ user: PublicUser; token: string }> {
    const data = await request<{ user: PublicUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    return data;
  },

  async logout(): Promise<void> {
    await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
  },

  // Profile
  updateProfile(payload: { name: string; phone: string; organization: string }): Promise<{ user: PublicUser }> {
    return request('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: { currentPassword: string; newPassword: string }): Promise<{ ok: boolean }> {
    return request('/api/profile/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Public Tracking
  trackByCode(code: string): Promise<{ complaint: PublicTrackedComplaint }> {
    return request(`/api/track/${encodeURIComponent(code.trim())}`);
  },

  // Image Upload
  uploadImage(dataUrl: string): Promise<{ url: string }> {
    return request('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
  },

  // Complaints
  listComplaints(params?: {
    q?: string;
    status?: string;
    priority?: string;
    category?: string;
    departmentId?: string;
    overdue?: boolean;
    fromDate?: string;
    toDate?: string;
  }): Promise<{ complaints: Complaint[] }> {
    const qs = new URLSearchParams();
    if (params) {
      if (params.q) qs.set('q', params.q);
      if (params.status && params.status !== 'All') qs.set('status', params.status);
      if (params.priority && params.priority !== 'All') qs.set('priority', params.priority);
      if (params.category && params.category !== 'All') qs.set('category', params.category);
      if (params.departmentId && params.departmentId !== 'All') qs.set('departmentId', params.departmentId);
      if (params.overdue) qs.set('overdue', 'true');
      if (params.fromDate) qs.set('fromDate', params.fromDate);
      if (params.toDate) qs.set('toDate', params.toDate);
    }
    const query = qs.toString();
    return request(`/api/complaints${query ? `?${query}` : ''}`);
  },

  getComplaint(idOrCode: string): Promise<{ complaint: Complaint }> {
    return request(`/api/complaints/${encodeURIComponent(idOrCode)}`);
  },

  createComplaint(payload: {
    title: string;
    category: ComplaintCategory;
    description: string;
    location: string;
    priority: ComplaintPriority;
    images: string[];
  }): Promise<{ complaint: Complaint }> {
    return request('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  reopenComplaint(id: string, reason: string): Promise<{ complaint: Complaint }> {
    return request(`/api/complaints/${encodeURIComponent(id)}/reopen`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  submitFeedback(id: string, rating: number, comment: string): Promise<{ complaint: Complaint }> {
    return request(`/api/complaints/${encodeURIComponent(id)}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    });
  },

  // Admin
  adminUpdateComplaint(
    id: string,
    payload: {
      status?: ComplaintStatus;
      priority?: ComplaintPriority;
      departmentId?: string | null;
      assignedStaff?: string | null;
      internalNotes?: string;
      resolutionComment?: string;
      rejectionReason?: string;
      statusNote?: string;
    }
  ): Promise<{ complaint: Complaint }> {
    return request(`/api/admin/complaints/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getAdminAnalytics(): Promise<{ analytics: DashboardAnalytics }> {
    return request('/api/admin/analytics');
  },

  async downloadCsvReport(params?: {
    q?: string;
    status?: string;
    priority?: string;
    category?: string;
    departmentId?: string;
    overdue?: boolean;
    fromDate?: string;
    toDate?: string;
  }): Promise<void> {
    const qs = new URLSearchParams();
    if (params) {
      if (params.q) qs.set('q', params.q);
      if (params.status && params.status !== 'All') qs.set('status', params.status);
      if (params.priority && params.priority !== 'All') qs.set('priority', params.priority);
      if (params.category && params.category !== 'All') qs.set('category', params.category);
      if (params.departmentId && params.departmentId !== 'All') qs.set('departmentId', params.departmentId);
      if (params.overdue) qs.set('overdue', 'true');
      if (params.fromDate) qs.set('fromDate', params.fromDate);
      if (params.toDate) qs.set('toDate', params.toDate);
    }
    const headers = new Headers({ 'X-Requested-With': 'XMLHttpRequest' });
    if (inMemoryToken) {
      headers.set('Authorization', `Bearer ${inMemoryToken}`);
    }
    const res = await fetch(`/api/admin/export${qs.toString() ? `?${qs.toString()}` : ''}`, {
      headers,
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error('Failed to export CSV report.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-complaints-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // Departments
  listDepartments(): Promise<{ departments: Department[] }> {
    return request('/api/departments');
  },

  createDepartment(payload: {
    name: string;
    categoryFocus: ComplaintCategory[];
    leadName: string;
    leadEmail: string;
    staff: string[];
    slaHours: number;
  }): Promise<{ department: Department }> {
    return request('/api/admin/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateDepartment(
    id: string,
    payload: Partial<{
      name: string;
      categoryFocus: ComplaintCategory[];
      leadName: string;
      leadEmail: string;
      staff: string[];
      slaHours: number;
    }>
  ): Promise<{ department: Department }> {
    return request(`/api/admin/departments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteDepartment(id: string): Promise<{ ok: boolean }> {
    return request(`/api/admin/departments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // Admin Users
  listAdminUsers(): Promise<{ users: AdminUserRow[] }> {
    return request('/api/admin/users');
  },

  updateAdminUser(id: string, payload: { active?: boolean; role?: UserRole }): Promise<{ user: PublicUser }> {
    return request(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // Notifications
  listNotifications(): Promise<{ notifications: AppNotification[]; unreadCount: number }> {
    return request('/api/notifications');
  },

  markNotificationRead(id: string): Promise<{ notification: AppNotification }> {
    return request(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  markAllNotificationsRead(): Promise<{ ok: boolean }> {
    return request('/api/notifications/read-all', {
      method: 'POST',
    });
  },
};
