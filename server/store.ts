import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AppNotification,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  Department,
  PublicUser,
  UserRole,
} from '../src/types/domain.ts';

export interface StoredUser extends PublicUser {
  passwordSalt: string;
  passwordHash: string;
}

export interface DatabaseState {
  sequenceCounter: number;
  users: StoredUser[];
  departments: Department[];
  complaints: Complaint[];
  notifications: AppNotification[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const hashBuf = Buffer.from(hash, 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (hashBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(hashBuf, expectedBuf);
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    organization: user.organization,
    active: user.active,
    createdAt: user.createdAt,
  };
}

function daysAgoIso(days: number, hoursOffset = 0): string {
  const ms = Date.now() - days * 24 * 60 * 60 * 1000 + hoursOffset * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

function hoursFromIso(baseIso: string, hours: number): string {
  return new Date(new Date(baseIso).getTime() + hours * 60 * 60 * 1000).toISOString();
}

function createInitialState(): DatabaseState {
  const adminCreds = hashPassword('Admin123!');
  const userCreds = hashPassword('User123!');
  const rahulCreds = hashPassword('Student123!');
  const ananyaCreds = hashPassword('Resident123!');

  const adminUser: StoredUser = {
    id: 'usr-admin-1',
    name: 'Arjun Mehta',
    email: 'admin@smartcomplaint.com',
    role: 'admin',
    phone: '+91 98201 44100',
    organization: 'Central Operations & Administration',
    active: true,
    createdAt: daysAgoIso(90),
    passwordSalt: adminCreds.salt,
    passwordHash: adminCreds.hash,
  };

  const primaryUser: StoredUser = {
    id: 'usr-user-1',
    name: 'Priya Sharma',
    email: 'user@smartcomplaint.com',
    role: 'user',
    phone: '+91 98112 77821',
    organization: 'North Campus Engineering Block',
    active: true,
    createdAt: daysAgoIso(65),
    passwordSalt: userCreds.salt,
    passwordHash: userCreds.hash,
  };

  const rahulUser: StoredUser = {
    id: 'usr-user-2',
    name: 'Rahul Verma',
    email: 'rahul.verma@smartcomplaint.com',
    role: 'user',
    phone: '+91 97400 21890',
    organization: 'Hostel Wing C, Room 312',
    active: true,
    createdAt: daysAgoIso(45),
    passwordSalt: rahulCreds.salt,
    passwordHash: rahulCreds.hash,
  };

  const ananyaUser: StoredUser = {
    id: 'usr-user-3',
    name: 'Ananya Iyer',
    email: 'ananya.iyer@smartcomplaint.com',
    role: 'user',
    phone: '+91 99012 33412',
    organization: 'Maple Residency Society',
    active: true,
    createdAt: daysAgoIso(32),
    passwordSalt: ananyaCreds.salt,
    passwordHash: ananyaCreds.hash,
  };

  const departments: Department[] = [
    {
      id: 'dept-water',
      name: 'Water & Plumbing Works',
      categoryFocus: ['Water Supply'],
      leadName: 'Ramesh Nair',
      leadEmail: 'ramesh.nair@smartcomplaint.com',
      staff: ['Ramesh Nair', 'Vikram Das', 'Prakash Rao'],
      slaHours: 24,
      createdAt: daysAgoIso(90),
    },
    {
      id: 'dept-elec',
      name: 'Electrical & Power Grid',
      categoryFocus: ['Electricity'],
      leadName: 'Karthik Menon',
      leadEmail: 'karthik.menon@smartcomplaint.com',
      staff: ['Karthik Menon', 'Suresh Patel', 'Deepak Jain'],
      slaHours: 12,
      createdAt: daysAgoIso(90),
    },
    {
      id: 'dept-roads',
      name: 'Civil & Road Maintenance',
      categoryFocus: ['Roads & Infrastructure'],
      leadName: 'Deepak Kulkarni',
      leadEmail: 'deepak.kulkarni@smartcomplaint.com',
      staff: ['Deepak Kulkarni', 'Manoj Tiwari'],
      slaHours: 48,
      createdAt: daysAgoIso(90),
    },
    {
      id: 'dept-sanitation',
      name: 'Sanitation & Waste Services',
      categoryFocus: ['Sanitation & Garbage'],
      leadName: 'Meena Kumari',
      leadEmail: 'meena.kumari@smartcomplaint.com',
      staff: ['Meena Kumari', 'Anita Rao', 'Sunil Kumar'],
      slaHours: 24,
      createdAt: daysAgoIso(90),
    },
    {
      id: 'dept-facilities',
      name: 'Campus & Facility Operations',
      categoryFocus: ['College Facilities', 'Other'],
      leadName: 'Sanjay Gupta',
      leadEmail: 'sanjay.gupta@smartcomplaint.com',
      staff: ['Sanjay Gupta', 'Neha Joshi'],
      slaHours: 36,
      createdAt: daysAgoIso(90),
    },
    {
      id: 'dept-it',
      name: 'IT & Network Infrastructure',
      categoryFocus: ['Internet & Wi-Fi'],
      leadName: 'Rohan Kapoor',
      leadEmail: 'rohan.kapoor@smartcomplaint.com',
      staff: ['Rohan Kapoor', 'Divya Krishnan'],
      slaHours: 12,
      createdAt: daysAgoIso(90),
    },
    {
      id: 'dept-safety',
      name: 'Campus & Public Security',
      categoryFocus: ['Public Safety'],
      leadName: 'Harish Verma',
      leadEmail: 'harish.verma@smartcomplaint.com',
      staff: ['Harish Verma', 'Ajay Singh'],
      slaHours: 6,
      createdAt: daysAgoIso(90),
    },
  ];

  const c1Created = daysAgoIso(5, 2);
  const c2Created = daysAgoIso(4, 1);
  const c3Created = daysAgoIso(9, 0);
  const c4Created = daysAgoIso(1, 3);
  const c5Created = daysAgoIso(3, 4);
  const c6Created = daysAgoIso(0, -5);
  const c7Created = daysAgoIso(12, 0);
  const c8Created = daysAgoIso(6, 1);

  const complaints: Complaint[] = [
    {
      id: 'cmp-1',
      complaintCode: 'CMP-2026-0001',
      userId: primaryUser.id,
      userName: primaryUser.name,
      userEmail: primaryUser.email,
      userPhone: primaryUser.phone,
      title: 'Main sidewalk water valve leakage near Science Annex',
      category: 'Water Supply',
      description:
        'A pressurized water supply valve inside the pavement chamber outside the Science Annex has been continuously leaking since early morning, flooding the pedestrian walkway.',
      location: 'Science Annex East Walk, Gate 2',
      priority: 'Urgent',
      status: 'In Progress',
      images: ['/src/assets/images/issue_water_leakage_1796101036175.jpg'],
      departmentId: 'dept-water',
      departmentName: 'Water & Plumbing Works',
      assignedStaff: 'Ramesh Nair',
      internalNotes: 'Shutoff wrench team dispatched; gasket replacement kit ordered from central store.',
      resolutionComment: '',
      rejectionReason: '',
      reopenReason: '',
      createdAt: c1Created,
      updatedAt: daysAgoIso(0, -3),
      dueAt: hoursFromIso(c1Created, 24),
      resolvedAt: null,
      history: [
        {
          id: 'hist-101',
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: c1Created,
          updatedBy: primaryUser.name,
          updatedByRole: 'user',
          note: 'Complaint logged via web portal with field photograph.',
        },
        {
          id: 'hist-102',
          previousStatus: 'Submitted',
          newStatus: 'Under Review',
          timestamp: hoursFromIso(c1Created, 1.5),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Verified high water loss; escalated to Urgent SLA.',
        },
        {
          id: 'hist-103',
          previousStatus: 'Under Review',
          newStatus: 'Assigned',
          timestamp: hoursFromIso(c1Created, 2),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Assigned to Water & Plumbing Works (Lead: Ramesh Nair).',
        },
        {
          id: 'hist-104',
          previousStatus: 'Assigned',
          newStatus: 'In Progress',
          timestamp: daysAgoIso(0, -3),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Technician isolated branch line and began flange replacement.',
        },
      ],
      feedback: null,
    },
    {
      id: 'cmp-2',
      complaintCode: 'CMP-2026-0002',
      userId: primaryUser.id,
      userName: primaryUser.name,
      userEmail: primaryUser.email,
      userPhone: primaryUser.phone,
      title: 'Deep asphalt pothole along Administration Road',
      category: 'Roads & Infrastructure',
      description:
        'A sharp pothole next to the concrete curb on Administration Road is collecting rainwater and posing a hazard to cyclists and shuttle buses.',
      location: 'Administration Hall Access Road, Lane 1',
      priority: 'High',
      status: 'Resolved',
      images: ['/src/assets/images/issue_road_pothole_1796101035935.jpg'],
      departmentId: 'dept-roads',
      departmentName: 'Civil & Road Maintenance',
      assignedStaff: 'Deepak Kulkarni',
      internalNotes: 'Cold-mix asphalt patch completed and compacted by civil crew.',
      resolutionComment:
        'Pothole cleaned, primed with tack coat, and filled with compacted hot-mix asphalt. Road surface leveled and barrier cones cleared.',
      rejectionReason: '',
      reopenReason: '',
      createdAt: c2Created,
      updatedAt: daysAgoIso(1, 2),
      dueAt: hoursFromIso(c2Created, 48),
      resolvedAt: daysAgoIso(1, 2),
      history: [
        {
          id: 'hist-201',
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: c2Created,
          updatedBy: primaryUser.name,
          updatedByRole: 'user',
          note: 'Submitted with safety cone photo.',
        },
        {
          id: 'hist-202',
          previousStatus: 'Submitted',
          newStatus: 'Assigned',
          timestamp: hoursFromIso(c2Created, 4),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Assigned to Civil & Road Maintenance.',
        },
        {
          id: 'hist-203',
          previousStatus: 'Assigned',
          newStatus: 'In Progress',
          timestamp: hoursFromIso(c2Created, 18),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Patching crew mobilized on site.',
        },
        {
          id: 'hist-204',
          previousStatus: 'In Progress',
          newStatus: 'Resolved',
          timestamp: daysAgoIso(1, 2),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Surface repair verified and reopened to traffic.',
        },
      ],
      feedback: null,
    },
    {
      id: 'cmp-3',
      complaintCode: 'CMP-2026-0003',
      userId: primaryUser.id,
      userName: primaryUser.name,
      userEmail: primaryUser.email,
      userPhone: primaryUser.phone,
      title: 'Pedestrian pathway streetlight outage and open junction box',
      category: 'Electricity',
      description:
        'Three consecutive walkway lamps near the West Library Promenade are flickering and the pole access panel latch is loose.',
      location: 'West Library Promenade, Pole #14',
      priority: 'High',
      status: 'Closed',
      images: ['/src/assets/images/issue_streetlight_outage_1796101036953.jpg'],
      departmentId: 'dept-elec',
      departmentName: 'Electrical & Power Grid',
      assignedStaff: 'Karthik Menon',
      internalNotes: 'Replaced faulty relay contactor and secured panel lock.',
      resolutionComment:
        'Replaced corroded relay module, tested earthing continuity, and locked weatherproof access panel.',
      rejectionReason: '',
      reopenReason: '',
      createdAt: c3Created,
      updatedAt: daysAgoIso(6, 5),
      dueAt: hoursFromIso(c3Created, 12),
      resolvedAt: daysAgoIso(7, 2),
      history: [
        {
          id: 'hist-301',
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: c3Created,
          updatedBy: primaryUser.name,
          updatedByRole: 'user',
          note: 'Reported evening outage.',
        },
        {
          id: 'hist-302',
          previousStatus: 'Submitted',
          newStatus: 'Assigned',
          timestamp: hoursFromIso(c3Created, 1),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Assigned to Electrical & Power Grid.',
        },
        {
          id: 'hist-303',
          previousStatus: 'Assigned',
          newStatus: 'In Progress',
          timestamp: hoursFromIso(c3Created, 3),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Technician inspecting pole circuit.',
        },
        {
          id: 'hist-304',
          previousStatus: 'In Progress',
          newStatus: 'Resolved',
          timestamp: daysAgoIso(7, 2),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Lights restored and panel locked.',
        },
        {
          id: 'hist-305',
          previousStatus: 'Resolved',
          newStatus: 'Closed',
          timestamp: daysAgoIso(6, 5),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Closed following complainant confirmation.',
        },
      ],
      feedback: {
        rating: 5,
        comment: 'Prompt repair before nightfall and clear status updates throughout.',
        submittedAt: daysAgoIso(6, 6),
        submittedBy: primaryUser.name,
      },
    },
    {
      id: 'cmp-4',
      complaintCode: 'CMP-2026-0004',
      userId: primaryUser.id,
      userName: primaryUser.name,
      userEmail: primaryUser.email,
      userPhone: primaryUser.phone,
      title: 'Intermittent Wi-Fi dropouts in Lecture Hall 204',
      category: 'Internet & Wi-Fi',
      description:
        'Access point on the second floor drops connections every 15 minutes during afternoon labs, affecting 60+ students.',
      location: 'Engineering Block, Lecture Hall 204',
      priority: 'Medium',
      status: 'Under Review',
      images: [],
      departmentId: null,
      departmentName: null,
      assignedStaff: null,
      internalNotes: 'Checking PoE switch logs for port flapping.',
      resolutionComment: '',
      rejectionReason: '',
      reopenReason: '',
      createdAt: c4Created,
      updatedAt: daysAgoIso(0, -10),
      dueAt: hoursFromIso(c4Created, 36),
      resolvedAt: null,
      history: [
        {
          id: 'hist-401',
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: c4Created,
          updatedBy: primaryUser.name,
          updatedByRole: 'user',
          note: 'Complaint submitted.',
        },
        {
          id: 'hist-402',
          previousStatus: 'Submitted',
          newStatus: 'Under Review',
          timestamp: daysAgoIso(0, -10),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Under initial triage by operations desk.',
        },
      ],
      feedback: null,
    },
    {
      id: 'cmp-5',
      complaintCode: 'CMP-2026-0005',
      userId: rahulUser.id,
      userName: rahulUser.name,
      userEmail: rahulUser.email,
      userPhone: rahulUser.phone,
      title: 'Overflowing waste bins behind Hostel Wing C',
      category: 'Sanitation & Garbage',
      description:
        'Collection bins behind Wing C have not been cleared for two days, causing odor near the ground floor study room.',
      location: 'Hostel Wing C Service Courtyard',
      priority: 'Urgent',
      status: 'Assigned',
      images: [],
      departmentId: 'dept-sanitation',
      departmentName: 'Sanitation & Waste Services',
      assignedStaff: 'Meena Kumari',
      internalNotes: 'Escalated — past 24h SLA window. Priority pickup truck scheduled.',
      resolutionComment: '',
      rejectionReason: '',
      reopenReason: '',
      createdAt: c5Created,
      updatedAt: daysAgoIso(2, 0),
      dueAt: hoursFromIso(c5Created, 24),
      resolvedAt: null,
      history: [
        {
          id: 'hist-501',
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: c5Created,
          updatedBy: rahulUser.name,
          updatedByRole: 'user',
          note: 'Reported sanitation backlog.',
        },
        {
          id: 'hist-502',
          previousStatus: 'Submitted',
          newStatus: 'Assigned',
          timestamp: daysAgoIso(2, 0),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Assigned to Meena Kumari for immediate clearance.',
        },
      ],
      feedback: null,
    },
    {
      id: 'cmp-6',
      complaintCode: 'CMP-2026-0006',
      userId: ananyaUser.id,
      userName: ananyaUser.name,
      userEmail: ananyaUser.email,
      userPhone: ananyaUser.phone,
      title: 'Broken biometric turnstile at South Visitor Gate',
      category: 'Public Safety',
      description:
        'Entry lane 2 turnstile remains unlocked even without badge scan during shift change.',
      location: 'South Visitor Gate, Security Booth B',
      priority: 'Urgent',
      status: 'Submitted',
      images: [],
      departmentId: null,
      departmentName: null,
      assignedStaff: null,
      internalNotes: '',
      resolutionComment: '',
      rejectionReason: '',
      reopenReason: '',
      createdAt: c6Created,
      updatedAt: c6Created,
      dueAt: hoursFromIso(c6Created, 6),
      resolvedAt: null,
      history: [
        {
          id: 'hist-601',
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: c6Created,
          updatedBy: ananyaUser.name,
          updatedByRole: 'user',
          note: 'Urgent safety gate malfunction reported.',
        },
      ],
      feedback: null,
    },
    {
      id: 'cmp-7',
      complaintCode: 'CMP-2026-0007',
      userId: rahulUser.id,
      userName: rahulUser.name,
      userEmail: rahulUser.email,
      userPhone: rahulUser.phone,
      title: 'Projector calibration drift in Seminar Room 101',
      category: 'College Facilities',
      description:
        'Ceiling-mounted laser projector displays distorted color channels and needs keystone recalibration.',
      location: 'Academic Block A, Seminar Room 101',
      priority: 'Low',
      status: 'Resolved',
      images: [],
      departmentId: 'dept-facilities',
      departmentName: 'Campus & Facility Operations',
      assignedStaff: 'Sanjay Gupta',
      internalNotes: 'HDMI coupler replaced and color profile reset.',
      resolutionComment:
        'Replaced loose HDMI extender cable and recalibrated projector alignment and color temperature.',
      rejectionReason: '',
      reopenReason: '',
      createdAt: c7Created,
      updatedAt: daysAgoIso(10, 4),
      dueAt: hoursFromIso(c7Created, 48),
      resolvedAt: daysAgoIso(10, 4),
      history: [
        {
          id: 'hist-701',
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: c7Created,
          updatedBy: rahulUser.name,
          updatedByRole: 'user',
          note: 'Submitted AV maintenance request.',
        },
        {
          id: 'hist-702',
          previousStatus: 'Submitted',
          newStatus: 'Assigned',
          timestamp: hoursFromIso(c7Created, 6),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Assigned to Campus & Facility Operations.',
        },
        {
          id: 'hist-703',
          previousStatus: 'Assigned',
          newStatus: 'Resolved',
          timestamp: daysAgoIso(10, 4),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'AV setup verified with faculty coordinator.',
        },
      ],
      feedback: {
        rating: 4,
        comment: 'Fixed cleanly before morning lectures. Appreciated the technician follow-up.',
        submittedAt: daysAgoIso(9, 2),
        submittedBy: rahulUser.name,
      },
    },
    {
      id: 'cmp-8',
      complaintCode: 'CMP-2026-0008',
      userId: ananyaUser.id,
      userName: ananyaUser.name,
      userEmail: ananyaUser.email,
      userPhone: ananyaUser.phone,
      title: 'Request for personal office mini-fridge power socket',
      category: 'Other',
      description: 'Requesting dedicated 16A socket installation for personal appliance in shared cubicle.',
      location: 'Maple Residency Admin Pod 4',
      priority: 'Low',
      status: 'Rejected',
      images: [],
      departmentId: 'dept-elec',
      departmentName: 'Electrical & Power Grid',
      assignedStaff: 'Karthik Menon',
      internalNotes: 'Conflicts with shared workstation electrical load policy.',
      resolutionComment: '',
      rejectionReason:
        'Personal high-draw appliances are not permitted inside shared workspace cubicles under facility fire safety rules. Shared pantry refrigerators are available on Floor 2.',
      reopenReason: '',
      createdAt: c8Created,
      updatedAt: daysAgoIso(5, 3),
      dueAt: hoursFromIso(c8Created, 72),
      resolvedAt: null,
      history: [
        {
          id: 'hist-801',
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: c8Created,
          updatedBy: ananyaUser.name,
          updatedByRole: 'user',
          note: 'Submitted electrical modification request.',
        },
        {
          id: 'hist-802',
          previousStatus: 'Submitted',
          newStatus: 'Under Review',
          timestamp: hoursFromIso(c8Created, 5),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Reviewed against building safety code.',
        },
        {
          id: 'hist-803',
          previousStatus: 'Under Review',
          newStatus: 'Rejected',
          timestamp: daysAgoIso(5, 3),
          updatedBy: adminUser.name,
          updatedByRole: 'admin',
          note: 'Rejected due to fire safety load policy.',
        },
      ],
      feedback: null,
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      userId: primaryUser.id,
      complaintId: 'cmp-2',
      complaintCode: 'CMP-2026-0002',
      title: 'Complaint Resolved',
      message: 'Your complaint CMP-2026-0002 (Deep asphalt pothole along Administration Road) has been marked Resolved. Please share your feedback.',
      type: 'resolved',
      read: false,
      createdAt: daysAgoIso(1, 2),
    },
    {
      id: 'notif-2',
      userId: primaryUser.id,
      complaintId: 'cmp-1',
      complaintCode: 'CMP-2026-0001',
      title: 'Status Updated to In Progress',
      message: 'Water & Plumbing Works technician Ramesh Nair is actively repairing the valve leak for CMP-2026-0001.',
      type: 'status_changed',
      read: false,
      createdAt: daysAgoIso(0, -3),
    },
    {
      id: 'notif-3',
      userId: primaryUser.id,
      complaintId: 'cmp-4',
      complaintCode: 'CMP-2026-0004',
      title: 'Complaint Under Review',
      message: 'Operations desk has started reviewing CMP-2026-0004 (Intermittent Wi-Fi dropouts in Lecture Hall 204).',
      type: 'status_changed',
      read: true,
      createdAt: daysAgoIso(0, -10),
    },
    {
      id: 'notif-4',
      userId: adminUser.id,
      complaintId: 'cmp-6',
      complaintCode: 'CMP-2026-0006',
      title: 'Urgent Complaint Submitted',
      message: 'Ananya Iyer reported an Urgent Public Safety issue (CMP-2026-0006) at South Visitor Gate.',
      type: 'submitted',
      read: false,
      createdAt: c6Created,
    },
    {
      id: 'notif-5',
      userId: adminUser.id,
      complaintId: 'cmp-5',
      complaintCode: 'CMP-2026-0005',
      title: 'SLA Warning on CMP-2026-0005',
      message: 'Urgent sanitation issue CMP-2026-0005 at Hostel Wing C requires immediate completion.',
      type: 'assigned',
      read: false,
      createdAt: daysAgoIso(1, 0),
    },
  ];

  return {
    sequenceCounter: 8,
    users: [adminUser, primaryUser, rahulUser, ananyaUser],
    departments,
    complaints,
    notifications,
  };
}

let cachedState: DatabaseState | null = null;

export function ensureStorage(): DatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  if (cachedState) {
    return cachedState;
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseState;
      cachedState = parsed;
      return cachedState;
    } catch {
      const initial = createInitialState();
      saveState(initial);
      return initial;
    }
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

export function saveState(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  cachedState = state;
  const tempPath = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_FILE);
}

export function getSlaHoursForPriority(priority: ComplaintPriority, deptSla?: number): number {
  if (priority === 'Urgent') return Math.min(deptSla ?? 12, 12);
  if (priority === 'High') return deptSla ?? 24;
  if (priority === 'Medium') return deptSla ?? 48;
  return 72;
}

export function isComplaintOverdue(complaint: Complaint): boolean {
  if (
    complaint.status === 'Resolved' ||
    complaint.status === 'Closed' ||
    complaint.status === 'Rejected'
  ) {
    return false;
  }
  return Date.now() > new Date(complaint.dueAt).getTime();
}

export function createNotificationForUsers(
  state: DatabaseState,
  userIds: string[],
  payload: {
    complaintId: string;
    complaintCode: string;
    title: string;
    message: string;
    type: AppNotification['type'];
  }
): void {
  const uniqueIds = Array.from(new Set(userIds));
  const now = new Date().toISOString();
  for (const userId of uniqueIds) {
    state.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      userId,
      complaintId: payload.complaintId,
      complaintCode: payload.complaintCode,
      title: payload.title,
      message: payload.message,
      type: payload.type,
      read: false,
      createdAt: now,
    });
  }
}

export function isValidCategory(val: string): val is ComplaintCategory {
  return [
    'Water Supply',
    'Electricity',
    'Roads & Infrastructure',
    'Sanitation & Garbage',
    'College Facilities',
    'Internet & Wi-Fi',
    'Public Safety',
    'Other',
  ].includes(val);
}

export function isValidPriority(val: string): val is ComplaintPriority {
  return ['Low', 'Medium', 'High', 'Urgent'].includes(val);
}

export function isValidStatus(val: string): val is ComplaintStatus {
  return [
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'Resolved',
    'Closed',
    'Rejected',
    'Reopened',
  ].includes(val);
}

export function isValidRole(val: string): val is UserRole {
  return val === 'user' || val === 'admin';
}
