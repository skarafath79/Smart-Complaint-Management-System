export type UserRole = 'user' | 'admin';

export type ComplaintCategory =
  | 'Water Supply'
  | 'Electricity'
  | 'Roads & Infrastructure'
  | 'Sanitation & Garbage'
  | 'College Facilities'
  | 'Internet & Wi-Fi'
  | 'Public Safety'
  | 'Other';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Water Supply',
  'Electricity',
  'Roads & Infrastructure',
  'Sanitation & Garbage',
  'College Facilities',
  'Internet & Wi-Fi',
  'Public Safety',
  'Other',
];

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Closed'
  | 'Rejected'
  | 'Reopened';

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Rejected',
  'Reopened',
];

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export const COMPLAINT_PRIORITIES: ComplaintPriority[] = [
  'Low',
  'Medium',
  'High',
  'Urgent',
];

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  organization: string;
  active: boolean;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  categoryFocus: ComplaintCategory[];
  leadName: string;
  leadEmail: string;
  staff: string[];
  slaHours: number;
  createdAt: string;
}

export interface StatusHistoryEntry {
  id: string;
  previousStatus: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  timestamp: string;
  updatedBy: string;
  updatedByRole: UserRole;
  note: string;
}

export interface ComplaintFeedback {
  rating: number;
  comment: string;
  submittedAt: string;
  submittedBy: string;
}

export interface Complaint {
  id: string;
  complaintCode: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  title: string;
  category: ComplaintCategory;
  description: string;
  location: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  images: string[];
  departmentId: string | null;
  departmentName: string | null;
  assignedStaff: string | null;
  internalNotes: string;
  resolutionComment: string;
  rejectionReason: string;
  reopenReason: string;
  createdAt: string;
  updatedAt: string;
  dueAt: string;
  resolvedAt: string | null;
  history: StatusHistoryEntry[];
  feedback: ComplaintFeedback | null;
}

export interface PublicTrackedComplaint {
  complaintCode: string;
  title: string;
  category: ComplaintCategory;
  location: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  departmentName: string | null;
  assignedStaff: string | null;
  resolutionComment: string;
  rejectionReason: string;
  createdAt: string;
  updatedAt: string;
  dueAt: string;
  resolvedAt: string | null;
  history: StatusHistoryEntry[];
}

export interface AppNotification {
  id: string;
  userId: string;
  complaintId: string;
  complaintCode: string;
  title: string;
  message: string;
  type: 'submitted' | 'assigned' | 'status_changed' | 'resolved' | 'rejected' | 'reopened';
  read: boolean;
  createdAt: string;
}

export interface DashboardAnalytics {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  closed: number;
  rejected: number;
  urgent: number;
  overdue: number;
  avgResolutionHours: number;
  averageRating: number;
  feedbackCount: number;
  byStatus: { status: ComplaintStatus; count: number }[];
  byCategory: { category: ComplaintCategory; count: number }[];
  byDepartment: {
    departmentId: string;
    departmentName: string;
    total: number;
    resolved: number;
    pending: number;
    overdue: number;
  }[];
  byPriority: { priority: ComplaintPriority; count: number }[];
}
