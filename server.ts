import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  createNotificationForUsers,
  ensureStorage,
  getSlaHoursForPriority,
  hashPassword,
  isComplaintOverdue,
  isValidCategory,
  isValidPriority,
  isValidRole,
  isValidStatus,
  saveState,
  toPublicUser,
  UPLOAD_DIR,
  verifyPassword,
} from './server/store.ts';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  DashboardAnalytics,
  Department,
  PublicTrackedComplaint,
  PublicUser,
} from './src/types/domain.ts';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from './src/types/domain.ts';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_COOKIE_NAME = 'scms_session';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface SessionPayload {
  userId: string;
  exp: number;
}

interface AuthedRequest extends Request {
  currentUser?: PublicUser;
}

function signSession(userId: string): string {
  const payload: SessionPayload = {
    userId,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySession(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed.userId || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const xfProto = req.headers['x-forwarded-proto'];
  if (typeof xfProto === 'string' && xfProto.split(',')[0]?.trim() === 'https') {
    return true;
  }
  return req.secure;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const base = `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly`;
  if (isHttpsRequest(req)) {
    res.setHeader('Set-Cookie', `${base}; Secure; SameSite=None; Partitioned`);
  } else {
    res.setHeader('Set-Cookie', `${base}; SameSite=Lax`);
  }
}

function clearSessionCookie(req: Request, res: Response): void {
  const base = `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly`;
  if (isHttpsRequest(req)) {
    res.setHeader('Set-Cookie', `${base}; Secure; SameSite=None; Partitioned`);
  } else {
    res.setHeader('Set-Cookie', `${base}; SameSite=Lax`);
  }
}

function extractToken(req: Request): { token: string | null; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

function isSameOriginOrRequested(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (
    viaCookie &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
    !isSameOriginOrRequested(req)
  ) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  const payload = verifySession(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }
  const state = ensureStorage();
  const user = state.users.find((u) => u.id === payload.userId);
  if (!user || !user.active) {
    res.status(401).json({ error: 'Account unavailable or deactivated.' });
    return;
  }
  req.currentUser = toPublicUser(user);
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.currentUser?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

function sanitizeComplaintForUser(complaint: Complaint, role: string): Complaint {
  if (role === 'admin') {
    return complaint;
  }
  return {
    ...complaint,
    internalNotes: '',
  };
}

function csvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function filterComplaints(
  complaints: Complaint[],
  query: Request['query']
): Complaint[] {
  const q = typeof query.q === 'string' ? query.q.trim().toLowerCase() : '';
  const status = typeof query.status === 'string' ? query.status : '';
  const priority = typeof query.priority === 'string' ? query.priority : '';
  const category = typeof query.category === 'string' ? query.category : '';
  const departmentId = typeof query.departmentId === 'string' ? query.departmentId : '';
  const overdueOnly = query.overdue === 'true';
  const fromDate = typeof query.fromDate === 'string' ? query.fromDate : '';
  const toDate = typeof query.toDate === 'string' ? query.toDate : '';

  return complaints.filter((c) => {
    if (q) {
      const hay = `${c.complaintCode} ${c.title} ${c.userName} ${c.userEmail} ${c.category} ${c.location} ${c.departmentName ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (status && status !== 'All' && c.status !== status) return false;
    if (priority && priority !== 'All' && c.priority !== priority) return false;
    if (category && category !== 'All' && c.category !== category) return false;
    if (departmentId && departmentId !== 'All') {
      if (departmentId === 'unassigned') {
        if (c.departmentId !== null) return false;
      } else if (c.departmentId !== departmentId) {
        return false;
      }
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
}

async function startServer() {
  ensureStorage();
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Auth routes
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, phone, organization } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      res.status(400).json({ error: 'Please provide a valid name, email, and password (min 6 characters).' });
      return;
    }

    const state = ensureStorage();
    const normalizedEmail = email.trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const newUser = {
      id: `usr-${crypto.randomUUID()}`,
      name: name.trim(),
      email: normalizedEmail,
      role: 'user' as const,
      phone: typeof phone === 'string' ? phone.trim() : '',
      organization: typeof organization === 'string' ? organization.trim() : 'General Member',
      active: true,
      createdAt: new Date().toISOString(),
      passwordSalt: salt,
      passwordHash: hash,
    };

    state.users.push(newUser);
    saveState(state);

    const token = signSession(newUser.id);
    setSessionCookie(req, res, token);
    res.status(201).json({ user: toPublicUser(newUser), token });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const state = ensureStorage();
    const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (!user.active) {
      res.status(403).json({ error: 'This account has been deactivated by an administrator.' });
      return;
    }
    const token = signSession(user.id);
    setSessionCookie(req, res, token);
    res.json({ user: toPublicUser(user), token });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const { token } = extractToken(req);
    if (!token) {
      res.json({ user: null });
      return;
    }
    const payload = verifySession(token);
    if (!payload) {
      res.json({ user: null });
      return;
    }
    const state = ensureStorage();
    const user = state.users.find((u) => u.id === payload.userId);
    if (!user || !user.active) {
      res.json({ user: null });
      return;
    }
    res.json({ user: toPublicUser(user), token });
  });

  // Profile routes
  app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const { name, phone, organization } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }
    const state = ensureStorage();
    const user = state.users.find((u) => u.id === req.currentUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.name = name.trim();
    user.phone = typeof phone === 'string' ? phone.trim() : user.phone;
    user.organization = typeof organization === 'string' ? organization.trim() : user.organization;
    // Propagate updated user name onto user's complaints for consistency
    for (const c of state.complaints) {
      if (c.userId === user.id) {
        c.userName = user.name;
        c.userPhone = user.phone;
      }
    }
    saveState(state);
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/profile/password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const state = ensureStorage();
    const user = state.users.find((u) => u.id === req.currentUser!.id);
    if (!user || !verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    saveState(state);
    res.json({ ok: true });
  });

  // Public Complaint Tracking by Complaint Code (e.g. CMP-2026-0001)
  app.get('/api/track/:code', (req, res) => {
    const code = req.params.code?.trim().toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Complaint tracking ID is required.' });
      return;
    }
    const state = ensureStorage();
    const complaint = state.complaints.find((c) => c.complaintCode.toUpperCase() === code);
    if (!complaint) {
      res.status(404).json({ error: `No complaint found with tracking ID "${code}".` });
      return;
    }
    const tracked: PublicTrackedComplaint = {
      complaintCode: complaint.complaintCode,
      title: complaint.title,
      category: complaint.category,
      location: complaint.location,
      priority: complaint.priority,
      status: complaint.status,
      departmentName: complaint.departmentName,
      assignedStaff: complaint.assignedStaff,
      resolutionComment: complaint.resolutionComment,
      rejectionReason: complaint.rejectionReason,
      createdAt: complaint.createdAt,
      updatedAt: complaint.updatedAt,
      dueAt: complaint.dueAt,
      resolvedAt: complaint.resolvedAt,
      history: complaint.history,
    };
    res.json({ complaint: tracked });
  });

  // Image Uploads (authenticated, validated MIME + size, UUID filenames, path confined)
  app.post('/api/uploads', requireAuth, (req, res) => {
    const { dataUrl } = req.body ?? {};
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }
    const mimeType = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
      return;
    }
    const ext = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' ? '.webp' : '.jpg';
    const filename = `${crypto.randomUUID()}${ext}`;
    const resolved = path.resolve(UPLOAD_DIR, filename);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload target.' });
      return;
    }
    ensureStorage();
    fs.writeFileSync(resolved, buffer);
    res.status(201).json({ url: `/api/uploads/${filename}` });
  });

  app.get('/api/uploads/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!filename || !/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, filename);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  // Complaints routes
  app.get('/api/complaints', requireAuth, (req: AuthedRequest, res) => {
    const state = ensureStorage();
    const user = req.currentUser!;
    const scoped =
      user.role === 'admin'
        ? state.complaints
        : state.complaints.filter((c) => c.userId === user.id);

    const filtered = filterComplaints(scoped, req.query)
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((c) => sanitizeComplaintForUser(c, user.role));

    res.json({ complaints: filtered });
  });

  app.post('/api/complaints', requireAuth, (req: AuthedRequest, res) => {
    const { title, category, description, location, priority, images } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 5) {
      res.status(400).json({ error: 'Complaint title must be at least 5 characters.' });
      return;
    }
    if (typeof category !== 'string' || !isValidCategory(category)) {
      res.status(400).json({ error: 'Please select a valid complaint category.' });
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 15) {
      res.status(400).json({ error: 'Detailed description must be at least 15 characters.' });
      return;
    }
    if (typeof location !== 'string' || location.trim().length < 3) {
      res.status(400).json({ error: 'Location is required.' });
      return;
    }
    const resolvedPriority: ComplaintPriority =
      typeof priority === 'string' && isValidPriority(priority) ? priority : 'Medium';

    const sanitizedImages: string[] = Array.isArray(images)
      ? images
          .filter(
            (img): img is string =>
              typeof img === 'string' &&
              (img.startsWith('/api/uploads/') || img.startsWith('/src/assets/images/'))
          )
          .slice(0, 4)
      : [];

    const state = ensureStorage();
    state.sequenceCounter += 1;
    const paddedSeq = String(state.sequenceCounter).padStart(4, '0');
    const year = new Date().getFullYear();
    const complaintCode = `CMP-${year}-${paddedSeq}`;
    const now = new Date().toISOString();
    const slaHours = getSlaHoursForPriority(resolvedPriority);
    const dueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString();
    const user = req.currentUser!;

    const complaint: Complaint = {
      id: `cmp-${crypto.randomUUID()}`,
      complaintCode,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userPhone: user.phone,
      title: title.trim(),
      category,
      description: description.trim(),
      location: location.trim(),
      priority: resolvedPriority,
      status: 'Submitted',
      images: sanitizedImages,
      departmentId: null,
      departmentName: null,
      assignedStaff: null,
      internalNotes: '',
      resolutionComment: '',
      rejectionReason: '',
      reopenReason: '',
      createdAt: now,
      updatedAt: now,
      dueAt,
      resolvedAt: null,
      history: [
        {
          id: `hist-${crypto.randomUUID()}`,
          previousStatus: null,
          newStatus: 'Submitted',
          timestamp: now,
          updatedBy: user.name,
          updatedByRole: user.role,
          note: 'Complaint submitted via portal.',
        },
      ],
      feedback: null,
    };

    state.complaints.unshift(complaint);

    createNotificationForUsers(state, [user.id], {
      complaintId: complaint.id,
      complaintCode: complaint.complaintCode,
      title: 'Complaint Submitted',
      message: `Your complaint ${complaint.complaintCode} ("${complaint.title}") has been registered.`,
      type: 'submitted',
    });

    const adminIds = state.users.filter((u) => u.role === 'admin' && u.active).map((u) => u.id);
    createNotificationForUsers(state, adminIds, {
      complaintId: complaint.id,
      complaintCode: complaint.complaintCode,
      title: `${complaint.priority} Complaint Logged`,
      message: `${user.name} submitted ${complaint.complaintCode} in ${complaint.category} at ${complaint.location}.`,
      type: 'submitted',
    });

    saveState(state);
    res.status(201).json({ complaint });
  });

  app.get('/api/complaints/:id', requireAuth, (req: AuthedRequest, res) => {
    const state = ensureStorage();
    const user = req.currentUser!;
    const param = req.params.id;
    const complaint = state.complaints.find(
      (c) => c.id === param || c.complaintCode.toUpperCase() === param.toUpperCase()
    );
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    if (user.role !== 'admin' && complaint.userId !== user.id) {
      res.status(403).json({ error: 'You do not have permission to view this complaint.' });
      return;
    }
    res.json({ complaint: sanitizeComplaintForUser(complaint, user.role) });
  });

  app.post('/api/complaints/:id/reopen', requireAuth, (req: AuthedRequest, res) => {
    const { reason } = req.body ?? {};
    if (typeof reason !== 'string' || reason.trim().length < 5) {
      res.status(400).json({ error: 'Please explain why the complaint needs to be reopened (min 5 characters).' });
      return;
    }
    const state = ensureStorage();
    const user = req.currentUser!;
    const complaint = state.complaints.find((c) => c.id === req.params.id);
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    if (user.role !== 'admin' && complaint.userId !== user.id) {
      res.status(403).json({ error: 'Only the complainant or an admin can reopen this complaint.' });
      return;
    }
    if (complaint.status !== 'Resolved' && complaint.status !== 'Closed') {
      res.status(400).json({ error: 'Only Resolved or Closed complaints can be reopened.' });
      return;
    }

    const prevStatus = complaint.status;
    const now = new Date().toISOString();
    complaint.status = 'Reopened';
    complaint.reopenReason = reason.trim();
    complaint.resolvedAt = null;
    complaint.updatedAt = now;
    complaint.dueAt = new Date(
      Date.now() + getSlaHoursForPriority(complaint.priority) * 60 * 60 * 1000
    ).toISOString();
    complaint.history.push({
      id: `hist-${crypto.randomUUID()}`,
      previousStatus: prevStatus,
      newStatus: 'Reopened',
      timestamp: now,
      updatedBy: user.name,
      updatedByRole: user.role,
      note: `Reopened: ${reason.trim()}`,
    });

    const adminIds = state.users.filter((u) => u.role === 'admin' && u.active).map((u) => u.id);
    createNotificationForUsers(state, adminIds, {
      complaintId: complaint.id,
      complaintCode: complaint.complaintCode,
      title: 'Complaint Reopened',
      message: `${user.name} reopened ${complaint.complaintCode}: "${reason.trim()}"`,
      type: 'reopened',
    });
    if (user.id !== complaint.userId) {
      createNotificationForUsers(state, [complaint.userId], {
        complaintId: complaint.id,
        complaintCode: complaint.complaintCode,
        title: 'Complaint Reopened',
        message: `${complaint.complaintCode} was reopened for further review.`,
        type: 'reopened',
      });
    }

    saveState(state);
    res.json({ complaint: sanitizeComplaintForUser(complaint, user.role) });
  });

  app.post('/api/complaints/:id/feedback', requireAuth, (req: AuthedRequest, res) => {
    const { rating, comment } = req.body ?? {};
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
      return;
    }
    const state = ensureStorage();
    const user = req.currentUser!;
    const complaint = state.complaints.find((c) => c.id === req.params.id);
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    if (complaint.userId !== user.id) {
      res.status(403).json({ error: 'Only the original complainant can submit feedback.' });
      return;
    }
    if (complaint.status !== 'Resolved' && complaint.status !== 'Closed') {
      res.status(400).json({ error: 'Feedback can only be submitted after resolution.' });
      return;
    }
    complaint.feedback = {
      rating: numRating,
      comment: typeof comment === 'string' ? comment.trim() : '',
      submittedAt: new Date().toISOString(),
      submittedBy: user.name,
    };
    complaint.updatedAt = new Date().toISOString();
    saveState(state);
    res.json({ complaint: sanitizeComplaintForUser(complaint, user.role) });
  });

  // Admin Complaint Management
  app.patch('/api/admin/complaints/:id', requireAdmin, (req: AuthedRequest, res) => {
    const {
      status,
      priority,
      departmentId,
      assignedStaff,
      internalNotes,
      resolutionComment,
      rejectionReason,
      statusNote,
    } = req.body ?? {};

    const state = ensureStorage();
    const complaint = state.complaints.find((c) => c.id === req.params.id);
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const admin = req.currentUser!;
    const now = new Date().toISOString();
    const previousStatus = complaint.status;
    let nextStatus: ComplaintStatus = complaint.status;

    if (typeof status === 'string' && status.length > 0) {
      if (!isValidStatus(status)) {
        res.status(400).json({ error: 'Invalid complaint status.' });
        return;
      }
      if (status === 'Rejected') {
        const reason = typeof rejectionReason === 'string' ? rejectionReason.trim() : complaint.rejectionReason;
        if (!reason || reason.length < 5) {
          res.status(400).json({ error: 'Please provide a clear rejection reason (min 5 characters).' });
          return;
        }
        complaint.rejectionReason = reason;
      }
      nextStatus = status;
    }

    let departmentChanged = false;
    if (departmentId !== undefined) {
      if (departmentId === null || departmentId === '') {
        complaint.departmentId = null;
        complaint.departmentName = null;
      } else if (typeof departmentId === 'string') {
        const dept = state.departments.find((d) => d.id === departmentId);
        if (!dept) {
          res.status(400).json({ error: 'Selected department does not exist.' });
          return;
        }
        if (complaint.departmentId !== dept.id) {
          departmentChanged = true;
        }
        complaint.departmentId = dept.id;
        complaint.departmentName = dept.name;
        if (nextStatus === 'Submitted' || nextStatus === 'Under Review' || nextStatus === 'Reopened') {
          nextStatus = 'Assigned';
        }
      }
    }

    if (assignedStaff !== undefined) {
      complaint.assignedStaff =
        typeof assignedStaff === 'string' && assignedStaff.trim() ? assignedStaff.trim() : null;
    }

    if (typeof priority === 'string' && isValidPriority(priority)) {
      complaint.priority = priority;
    }
    if (typeof internalNotes === 'string') {
      complaint.internalNotes = internalNotes;
    }
    if (typeof resolutionComment === 'string') {
      complaint.resolutionComment = resolutionComment.trim();
    }
    if (typeof rejectionReason === 'string' && nextStatus === 'Rejected') {
      complaint.rejectionReason = rejectionReason.trim();
    }

    if (nextStatus === 'Resolved' || nextStatus === 'Closed') {
      if (!complaint.resolvedAt) {
        complaint.resolvedAt = now;
      }
    } else if (nextStatus !== 'Rejected') {
      complaint.resolvedAt = null;
    }

    const statusChanged = previousStatus !== nextStatus;
    complaint.status = nextStatus;
    complaint.updatedAt = now;

    if (statusChanged || departmentChanged || (typeof statusNote === 'string' && statusNote.trim())) {
      const noteParts: string[] = [];
      if (typeof statusNote === 'string' && statusNote.trim()) {
        noteParts.push(statusNote.trim());
      } else if (nextStatus === 'Rejected') {
        noteParts.push(`Rejected: ${complaint.rejectionReason}`);
      } else if (nextStatus === 'Resolved' && complaint.resolutionComment) {
        noteParts.push(complaint.resolutionComment);
      } else if (departmentChanged && complaint.departmentName) {
        noteParts.push(
          `Assigned to ${complaint.departmentName}${complaint.assignedStaff ? ` (${complaint.assignedStaff})` : ''}.`
        );
      } else {
        noteParts.push(`Status updated from ${previousStatus} to ${nextStatus}.`);
      }

      complaint.history.push({
        id: `hist-${crypto.randomUUID()}`,
        previousStatus,
        newStatus: nextStatus,
        timestamp: now,
        updatedBy: admin.name,
        updatedByRole: 'admin',
        note: noteParts.join(' '),
      });
    }

    // Notifications for complainant
    if (nextStatus === 'Resolved' && statusChanged) {
      createNotificationForUsers(state, [complaint.userId], {
        complaintId: complaint.id,
        complaintCode: complaint.complaintCode,
        title: 'Complaint Resolved',
        message: `${complaint.complaintCode} ("${complaint.title}") has been resolved. You can review the resolution and share feedback.`,
        type: 'resolved',
      });
    } else if (nextStatus === 'Rejected' && statusChanged) {
      createNotificationForUsers(state, [complaint.userId], {
        complaintId: complaint.id,
        complaintCode: complaint.complaintCode,
        title: 'Complaint Rejected',
        message: `${complaint.complaintCode} was rejected: ${complaint.rejectionReason}`,
        type: 'rejected',
      });
    } else if (departmentChanged || (nextStatus === 'Assigned' && statusChanged)) {
      createNotificationForUsers(state, [complaint.userId], {
        complaintId: complaint.id,
        complaintCode: complaint.complaintCode,
        title: 'Complaint Assigned',
        message: `${complaint.complaintCode} has been assigned to ${complaint.departmentName ?? 'operations team'}${complaint.assignedStaff ? ` (${complaint.assignedStaff})` : ''}.`,
        type: 'assigned',
      });
    } else if (statusChanged) {
      createNotificationForUsers(state, [complaint.userId], {
        complaintId: complaint.id,
        complaintCode: complaint.complaintCode,
        title: `Status Updated to ${nextStatus}`,
        message: `Your complaint ${complaint.complaintCode} moved from ${previousStatus} to ${nextStatus}.`,
        type: 'status_changed',
      });
    }

    saveState(state);
    res.json({ complaint });
  });

  // Admin Analytics & CSV Export
  app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
    const state = ensureStorage();
    const complaints = state.complaints;
    const total = complaints.length;
    const pending = complaints.filter((c) =>
      ['Submitted', 'Under Review', 'Assigned', 'Reopened'].includes(c.status)
    ).length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    const closed = complaints.filter((c) => c.status === 'Closed').length;
    const rejected = complaints.filter((c) => c.status === 'Rejected').length;
    const urgent = complaints.filter(
      (c) => c.priority === 'Urgent' && !['Resolved', 'Closed', 'Rejected'].includes(c.status)
    ).length;
    const overdue = complaints.filter((c) => isComplaintOverdue(c)).length;

    const resolvedItems = complaints.filter((c) => c.resolvedAt);
    const totalResHours = resolvedItems.reduce((acc, c) => {
      const start = new Date(c.createdAt).getTime();
      const end = new Date(c.resolvedAt!).getTime();
      return acc + Math.max(0.5, (end - start) / (1000 * 60 * 60));
    }, 0);
    const avgResolutionHours =
      resolvedItems.length > 0 ? Math.round((totalResHours / resolvedItems.length) * 10) / 10 : 0;

    const feedbackItems = complaints.filter((c) => c.feedback);
    const averageRating =
      feedbackItems.length > 0
        ? Math.round(
            (feedbackItems.reduce((sum, c) => sum + (c.feedback?.rating ?? 0), 0) /
              feedbackItems.length) *
              10
          ) / 10
        : 0;

    const byStatus = COMPLAINT_STATUSES.map((status) => ({
      status,
      count: complaints.filter((c) => c.status === status).length,
    }));

    const byCategory = COMPLAINT_CATEGORIES.map((category) => ({
      category,
      count: complaints.filter((c) => c.category === category).length,
    }));

    const byPriority = COMPLAINT_PRIORITIES.map((priority) => ({
      priority,
      count: complaints.filter((c) => c.priority === priority).length,
    }));

    const byDepartment = state.departments.map((dept) => {
      const items = complaints.filter((c) => c.departmentId === dept.id);
      return {
        departmentId: dept.id,
        departmentName: dept.name,
        total: items.length,
        resolved: items.filter((c) => c.status === 'Resolved' || c.status === 'Closed').length,
        pending: items.filter(
          (c) => !['Resolved', 'Closed', 'Rejected'].includes(c.status)
        ).length,
        overdue: items.filter((c) => isComplaintOverdue(c)).length,
      };
    });

    const analytics: DashboardAnalytics = {
      total,
      pending,
      inProgress,
      resolved: resolved + closed,
      closed,
      rejected,
      urgent,
      overdue,
      avgResolutionHours,
      averageRating,
      feedbackCount: feedbackItems.length,
      byStatus,
      byCategory,
      byDepartment,
      byPriority,
    };

    res.json({ analytics });
  });

  app.get('/api/admin/export', requireAdmin, (req, res) => {
    const state = ensureStorage();
    const filtered = filterComplaints(state.complaints, req.query).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const headers = [
      'Complaint ID',
      'Title',
      'Category',
      'Priority',
      'Status',
      'Complainant',
      'Email',
      'Location',
      'Department',
      'Assigned Staff',
      'Submitted At',
      'Due At',
      'Resolved At',
      'Rating',
      'Resolution Comment',
    ];

    const rows = filtered.map((c) =>
      [
        csvCell(c.complaintCode),
        csvCell(c.title),
        csvCell(c.category),
        csvCell(c.priority),
        csvCell(c.status),
        csvCell(c.userName),
        csvCell(c.userEmail),
        csvCell(c.location),
        csvCell(c.departmentName ?? 'Unassigned'),
        csvCell(c.assignedStaff ?? 'Unassigned'),
        csvCell(c.createdAt),
        csvCell(c.dueAt),
        csvCell(c.resolvedAt ?? ''),
        csvCell(c.feedback ? c.feedback.rating : ''),
        csvCell(c.resolutionComment || c.rejectionReason || ''),
      ].join(',')
    );

    const csv = [headers.map(csvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="smart-complaints-report.csv"');
    res.send(csv);
  });

  // Departments & Staff
  app.get('/api/departments', requireAuth, (_req, res) => {
    const state = ensureStorage();
    res.json({ departments: state.departments });
  });

  app.post('/api/admin/departments', requireAdmin, (req, res) => {
    const { name, categoryFocus, leadName, leadEmail, staff, slaHours } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Department name is required.' });
      return;
    }
    if (typeof leadName !== 'string' || leadName.trim().length < 2) {
      res.status(400).json({ error: 'Department lead name is required.' });
      return;
    }
    const state = ensureStorage();
    const staffList = Array.isArray(staff)
      ? staff.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim())
      : [leadName.trim()];
    if (!staffList.includes(leadName.trim())) {
      staffList.unshift(leadName.trim());
    }
    const focus: ComplaintCategory[] = Array.isArray(categoryFocus)
      ? categoryFocus.filter((c): c is ComplaintCategory => typeof c === 'string' && isValidCategory(c))
      : [];

    const dept: Department = {
      id: `dept-${crypto.randomUUID()}`,
      name: name.trim(),
      categoryFocus: focus.length > 0 ? focus : ['Other'],
      leadName: leadName.trim(),
      leadEmail: typeof leadEmail === 'string' ? leadEmail.trim() : '',
      staff: Array.from(new Set(staffList)),
      slaHours: Math.max(1, Math.min(720, Number(slaHours) || 24)),
      createdAt: new Date().toISOString(),
    };

    state.departments.push(dept);
    saveState(state);
    res.status(201).json({ department: dept });
  });

  app.patch('/api/admin/departments/:id', requireAdmin, (req, res) => {
    const { name, categoryFocus, leadName, leadEmail, staff, slaHours } = req.body ?? {};
    const state = ensureStorage();
    const dept = state.departments.find((d) => d.id === req.params.id);
    if (!dept) {
      res.status(404).json({ error: 'Department not found.' });
      return;
    }
    if (typeof name === 'string' && name.trim().length >= 2) {
      dept.name = name.trim();
      for (const c of state.complaints) {
        if (c.departmentId === dept.id) {
          c.departmentName = dept.name;
        }
      }
    }
    if (typeof leadName === 'string' && leadName.trim().length >= 2) {
      dept.leadName = leadName.trim();
    }
    if (typeof leadEmail === 'string') {
      dept.leadEmail = leadEmail.trim();
    }
    if (Array.isArray(staff)) {
      dept.staff = Array.from(
        new Set(
          staff.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim())
        )
      );
    }
    if (Array.isArray(categoryFocus)) {
      const valid = categoryFocus.filter(
        (c): c is ComplaintCategory => typeof c === 'string' && isValidCategory(c)
      );
      if (valid.length > 0) {
        dept.categoryFocus = valid;
      }
    }
    if (slaHours !== undefined && !Number.isNaN(Number(slaHours))) {
      dept.slaHours = Math.max(1, Math.min(720, Number(slaHours)));
    }
    saveState(state);
    res.json({ department: dept });
  });

  app.delete('/api/admin/departments/:id', requireAdmin, (req, res) => {
    const state = ensureStorage();
    const idx = state.departments.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Department not found.' });
      return;
    }
    const [removed] = state.departments.splice(idx, 1);
    for (const c of state.complaints) {
      if (c.departmentId === removed.id) {
        c.departmentId = null;
        c.departmentName = null;
      }
    }
    saveState(state);
    res.json({ ok: true });
  });

  // Admin Users Management
  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const state = ensureStorage();
    const users = state.users.map((u) => ({
      ...toPublicUser(u),
      complaintCount: state.complaints.filter((c) => c.userId === u.id).length,
    }));
    res.json({ users });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req: AuthedRequest, res) => {
    const { active, role } = req.body ?? {};
    const state = ensureStorage();
    const target = state.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.id === req.currentUser!.id && active === false) {
      res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
      return;
    }
    if (target.id === req.currentUser!.id && role && role !== 'admin') {
      res.status(400).json({ error: 'You cannot demote your own active session.' });
      return;
    }
    if (typeof active === 'boolean') {
      target.active = active;
    }
    if (typeof role === 'string' && isValidRole(role)) {
      target.role = role;
    }
    saveState(state);
    res.json({ user: toPublicUser(target) });
  });

  // Notifications
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const state = ensureStorage();
    const list = state.notifications
      .filter((n) => n.userId === req.currentUser!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const unreadCount = list.filter((n) => !n.read).length;
    res.json({ notifications: list, unreadCount });
  });

  app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const state = ensureStorage();
    const notif = state.notifications.find(
      (n) => n.id === req.params.id && n.userId === req.currentUser!.id
    );
    if (!notif) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    notif.read = true;
    saveState(state);
    res.json({ notification: notif });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const state = ensureStorage();
    for (const n of state.notifications) {
      if (n.userId === req.currentUser!.id) {
        n.read = true;
      }
    }
    saveState(state);
    res.json({ ok: true });
  });

  // Vite / Static Asset Mounting
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Complaint Management System running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
