import { useCallback, useEffect, useState } from 'react';
import { api } from './lib/api';
import { FeedbackProvider, useFeedback } from './components/FeedbackUI';
import { DashboardLayout } from './components/DashboardLayout';
import type {
  AppNotification,
  Complaint,
  DashboardAnalytics,
  Department,
  PublicUser,
} from './types/domain';
import { LandingPage } from './pages/LandingPage';
import type { AppRoute } from './pages/LandingPage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { PublicTrackerPage } from './pages/PublicTrackerPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { SubmitComplaintPage } from './pages/SubmitComplaintPage';
import { MyComplaintsPage } from './pages/MyComplaintsPage';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminComplaintsPage } from './pages/AdminComplaintsPage';
import { AdminDepartmentsUsersPage } from './pages/AdminDepartmentsUsersPage';
import { AdminReportsPage } from './pages/AdminReportsPage';
import { AdminFeedbackPage } from './pages/AdminFeedbackPage';

interface RouteState {
  route: AppRoute;
  param?: string;
}

function parseLocation(): RouteState {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(window.location.search);

  if (path === '/') return { route: 'landing' };
  if (path === '/about') return { route: 'about' };
  if (path === '/login') return { route: 'login' };
  if (path === '/register') return { route: 'register' };
  if (path === '/track') {
    return { route: 'track', param: searchParams.get('code') || undefined };
  }
  if (path.startsWith('/track/')) {
    return { route: 'track', param: decodeURIComponent(path.slice('/track/'.length)) };
  }
  if (path === '/dashboard') return { route: 'dashboard' };
  if (path === '/submit') return { route: 'submit' };
  if (path === '/my-complaints') return { route: 'my-complaints' };
  if (path.startsWith('/complaints/')) {
    return {
      route: 'complaint-detail',
      param: decodeURIComponent(path.slice('/complaints/'.length)),
    };
  }
  if (path === '/notifications') return { route: 'notifications' };
  if (path === '/profile') return { route: 'profile' };
  if (path === '/admin') return { route: 'admin-dashboard' };
  if (path === '/admin/complaints') {
    return {
      route: 'admin-complaints',
      param: searchParams.get('overdue') === 'true' ? 'overdue' : undefined,
    };
  }
  if (path === '/admin/departments') return { route: 'admin-departments' };
  if (path === '/admin/reports') return { route: 'admin-reports' };
  if (path === '/admin/feedback') return { route: 'admin-feedback' };
  return { route: 'landing' };
}

function buildPath(route: AppRoute, param?: string): string {
  switch (route) {
    case 'landing':
      return '/';
    case 'about':
      return '/about';
    case 'login':
      return '/login';
    case 'register':
      return '/register';
    case 'track':
      return param ? `/track/${encodeURIComponent(param)}` : '/track';
    case 'dashboard':
      return '/dashboard';
    case 'submit':
      return '/submit';
    case 'my-complaints':
      return '/my-complaints';
    case 'complaint-detail':
      return `/complaints/${encodeURIComponent(param || '')}`;
    case 'notifications':
      return '/notifications';
    case 'profile':
      return '/profile';
    case 'admin-dashboard':
      return '/admin';
    case 'admin-complaints':
      return param === 'overdue' ? '/admin/complaints?overdue=true' : '/admin/complaints';
    case 'admin-departments':
      return '/admin/departments';
    case 'admin-reports':
      return '/admin/reports';
    case 'admin-feedback':
      return '/admin/feedback';
  }
}

function AppContent() {
  const { notify } = useFeedback();
  const [routeState, setRouteState] = useState<RouteState>(() => parseLocation());
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  const navigate = useCallback((route: AppRoute, param?: string) => {
    const nextPath = buildPath(route, param);
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRouteState({ route, param });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRouteState(parseLocation());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadWorkspaceData = useCallback(async (currentUser: PublicUser) => {
    setDataLoading(true);
    try {
      const [cmpRes, deptRes, notifRes] = await Promise.all([
        api.listComplaints(),
        api.listDepartments(),
        api.listNotifications(),
      ]);
      setComplaints(cmpRes.complaints);
      setDepartments(deptRes.departments);
      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.unreadCount);

      if (currentUser.role === 'admin') {
        const analyticsRes = await api.getAdminAnalytics();
        setAnalytics(analyticsRes.analytics);
      } else {
        setAnalytics(null);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to sync workspace data.', {
        variant: 'error',
      });
    } finally {
      setDataLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    let active = true;
    api
      .getMe()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        if (res.user) {
          void loadWorkspaceData(res.user);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

  const handleAuthSuccess = (authedUser: PublicUser) => {
    setUser(authedUser);
    void loadWorkspaceData(authedUser);
    navigate(authedUser.role === 'admin' ? 'admin-dashboard' : 'dashboard');
    notify(`Signed in as ${authedUser.name}`, { variant: 'success' });
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session regardless
    }
    setUser(null);
    setComplaints([]);
    setNotifications([]);
    setUnreadCount(0);
    setAnalytics(null);
    navigate('landing');
    notify('Signed out', { variant: 'info' });
  };

  const handleComplaintCreated = (complaint: Complaint) => {
    setComplaints((prev) => [complaint, ...prev]);
    if (user) {
      void loadWorkspaceData(user);
    }
  };

  const handleComplaintUpdated = (updated: Complaint) => {
    setComplaints((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    if (user?.role === 'admin') {
      api
        .getAdminAnalytics()
        .then((res) => setAnalytics(res.analytics))
        .catch(() => {});
    }
    api
      .listNotifications()
      .then((res) => {
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
      })
      .catch(() => {});
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      notify('All notifications marked as read', { variant: 'success' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to mark notifications read.', {
        variant: 'error',
      });
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-500">Loading Smart Complaint Portal...</div>
      </div>
    );
  }

  const { route, param } = routeState;

  // Public pages
  if (route === 'landing') {
    return <LandingPage user={user} onNavigate={navigate} />;
  }
  if (route === 'about') {
    return <AboutPage user={user} onNavigate={navigate} />;
  }
  if (route === 'login') {
    if (user) {
      return (
        <LandingPage user={user} onNavigate={navigate} />
      );
    }
    return <LoginPage onSuccess={handleAuthSuccess} onNavigate={navigate} />;
  }
  if (route === 'register') {
    if (user) {
      return <LandingPage user={user} onNavigate={navigate} />;
    }
    return <RegisterPage onSuccess={handleAuthSuccess} onNavigate={navigate} />;
  }
  if (route === 'track' && !user) {
    return <PublicTrackerPage user={null} initialCode={param} onNavigate={navigate} />;
  }

  // Protected routes guard
  if (!user) {
    return <LoginPage onSuccess={handleAuthSuccess} onNavigate={navigate} />;
  }

  // Role guard for admin routes
  const isAdminRoute = route.startsWith('admin-');
  const effectiveRoute: AppRoute =
    isAdminRoute && user.role !== 'admin' ? 'dashboard' : route;

  const metaByRoute: Record<
    AppRoute,
    { title: string; breadcrumb: string }
  > = {
    landing: { title: 'Home', breadcrumb: 'Portal' },
    about: { title: 'Business Model', breadcrumb: 'About' },
    login: { title: 'Sign In', breadcrumb: 'Auth' },
    register: { title: 'Register', breadcrumb: 'Auth' },
    track: { title: 'Track Complaint', breadcrumb: 'Workspace / Track by ID' },
    dashboard: { title: 'Dashboard', breadcrumb: 'User Workspace / Overview' },
    submit: { title: 'Submit Complaint', breadcrumb: 'User Workspace / New Ticket' },
    'my-complaints': { title: 'My Complaints', breadcrumb: 'User Workspace / Tickets' },
    'complaint-detail': { title: 'Complaint Details', breadcrumb: 'Tickets / Record View' },
    notifications: { title: 'Notifications', breadcrumb: 'Workspace / Alerts' },
    profile: { title: 'Profile Settings', breadcrumb: 'Workspace / Account' },
    'admin-dashboard': { title: 'Admin Dashboard', breadcrumb: 'Admin Console / Overview' },
    'admin-complaints': { title: 'Complaint Management', breadcrumb: 'Admin Console / Queue' },
    'admin-departments': {
      title: 'Departments & Users',
      breadcrumb: 'Admin Console / Directory',
    },
    'admin-reports': { title: 'Reports & Analytics', breadcrumb: 'Admin Console / Reports' },
    'admin-feedback': { title: 'Feedback Center', breadcrumb: 'Admin Console / CSAT' },
  };

  const { title, breadcrumb } = metaByRoute[effectiveRoute];

  // Track inside dashboard layout if signed in
  if (effectiveRoute === 'track') {
    return (
      <PublicTrackerPage user={user} initialCode={param} onNavigate={navigate} />
    );
  }

  return (
    <DashboardLayout
      user={user}
      activeRoute={effectiveRoute}
      pageTitle={title}
      breadcrumb={breadcrumb}
      unreadCount={unreadCount}
      notifications={notifications}
      onMarkNotificationRead={handleMarkNotificationRead}
      onNavigate={navigate}
      onLogout={handleLogout}
    >
      {effectiveRoute === 'dashboard' && (
        <UserDashboardPage
          user={user}
          complaints={complaints}
          loading={dataLoading}
          onNavigate={navigate}
        />
      )}

      {effectiveRoute === 'submit' && (
        <SubmitComplaintPage
          onCreated={handleComplaintCreated}
          onNavigate={navigate}
        />
      )}

      {effectiveRoute === 'my-complaints' && (
        <MyComplaintsPage
          complaints={complaints}
          loading={dataLoading}
          onNavigate={navigate}
        />
      )}

      {effectiveRoute === 'complaint-detail' && (
        <ComplaintDetailPage
          complaintId={param || ''}
          user={user}
          departments={departments}
          onUpdated={handleComplaintUpdated}
          onNavigate={navigate}
          onSwitchToAdmin={async (targetComplaintId) => {
            try {
              const res = await api.login('admin@smartcomplaint.com', 'Admin123!');
              setUser(res.user);
              await loadWorkspaceData(res.user);
              navigate('complaint-detail', targetComplaintId);
              notify('Switched to Demo Admin', {
                description: 'You can now advance stages, assign staff, and resolve this complaint.',
                variant: 'success',
              });
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Unable to switch to Demo Admin.', {
                variant: 'error',
              });
            }
          }}
        />
      )}

      {effectiveRoute === 'notifications' && (
        <NotificationsPage
          notifications={notifications}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllRead}
          onNavigate={navigate}
        />
      )}

      {effectiveRoute === 'profile' && (
        <ProfilePage
          user={user}
          onUserUpdated={(u) => setUser(u)}
          onLogout={handleLogout}
        />
      )}

      {effectiveRoute === 'admin-dashboard' && (
        <AdminDashboardPage
          analytics={analytics}
          complaints={complaints}
          loading={dataLoading}
          onNavigate={navigate}
        />
      )}

      {effectiveRoute === 'admin-complaints' && (
        <AdminComplaintsPage
          complaints={complaints}
          departments={departments}
          initialOverdueOnly={param === 'overdue'}
          onUpdated={handleComplaintUpdated}
          onNavigate={navigate}
        />
      )}

      {effectiveRoute === 'admin-departments' && (
        <AdminDepartmentsUsersPage
          currentUser={user}
          departments={departments}
          onDepartmentsChanged={(next) => {
            setDepartments(next);
            if (user.role === 'admin') {
              void loadWorkspaceData(user);
            }
          }}
        />
      )}

      {effectiveRoute === 'admin-reports' && (
        <AdminReportsPage analytics={analytics} />
      )}

      {effectiveRoute === 'admin-feedback' && (
        <AdminFeedbackPage complaints={complaints} onNavigate={navigate} />
      )}
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <FeedbackProvider>
      <AppContent />
    </FeedbackProvider>
  );
}
