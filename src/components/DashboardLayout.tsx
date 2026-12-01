import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Search,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { AppNotification, PublicUser } from '../types/domain';
import type { AppRoute } from '../pages/LandingPage';
import { formatRelativeTime } from './StatusBadge';

interface DashboardLayoutProps {
  user: PublicUser;
  activeRoute: AppRoute;
  pageTitle: string;
  breadcrumb: string;
  unreadCount: number;
  notifications: AppNotification[];
  onMarkNotificationRead: (id: string) => void;
  onNavigate: (route: AppRoute, param?: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavItem {
  route: AppRoute;
  label: string;
  Icon: typeof LayoutDashboard;
  badge?: number;
}

export function DashboardLayout({
  user,
  activeRoute,
  pageTitle,
  breadcrumb,
  unreadCount,
  notifications,
  onMarkNotificationRead,
  onNavigate,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [quickTrack, setQuickTrack] = useState('');

  const userNav: NavItem[] = [
    { route: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { route: 'submit', label: 'Submit Complaint', Icon: FilePlus2 },
    { route: 'my-complaints', label: 'My Complaints', Icon: ClipboardList },
    { route: 'track', label: 'Track by ID', Icon: Search },
    { route: 'notifications', label: 'Notifications', Icon: Bell, badge: unreadCount },
    { route: 'profile', label: 'Profile Settings', Icon: UserIcon },
  ];

  const adminNav: NavItem[] = [
    { route: 'admin-dashboard', label: 'Admin Dashboard', Icon: Shield },
    { route: 'admin-complaints', label: 'Manage Complaints', Icon: ClipboardList },
    { route: 'admin-departments', label: 'Departments & Users', Icon: Building2 },
    { route: 'admin-reports', label: 'Reports & Analytics', Icon: BarChart3 },
    { route: 'admin-feedback', label: 'Feedback Center', Icon: MessageSquareHeart },
    { route: 'notifications', label: 'Notifications', Icon: Bell, badge: unreadCount },
    { route: 'profile', label: 'Profile Settings', Icon: UserIcon },
  ];

  const navItems = user.role === 'admin' ? adminNav : userNav;

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTrack.trim()) return;
    onNavigate('track', quickTrack.trim());
    setQuickTrack('');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
        <button
          type="button"
          onClick={() => onNavigate(user.role === 'admin' ? 'admin-dashboard' : 'dashboard')}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
        >
          Smart Complaint
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800 rounded-md"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-slate-100">
        <div className="text-xs font-medium text-slate-500">
          {user.role === 'admin' ? 'Administrator Workspace' : 'Citizen & Student Portal'}
        </div>
        <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">{user.name}</div>
        <div className="text-xs text-slate-500 truncate">{user.organization}</div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Sidebar Navigation">
        {navItems.map(({ route, label, Icon, badge }) => {
          const isActive = activeRoute === route;
          return (
            <button
              key={route}
              type="button"
              onClick={() => {
                onNavigate(route);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </span>
              {typeof badge === 'number' && badge > 0 && (
                <span className="ml-2 px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-blue-700 text-white rounded tabular-nums">
                  {badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-200 space-y-1">
          <button
            type="button"
            onClick={() => {
              onNavigate('landing');
              setSidebarOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Public Portal</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('about');
              setSidebarOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Business Model</span>
          </button>
        </div>
      </nav>

      <div className="p-3 border-t border-slate-200">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{renderSidebarContent()}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-slate-500 truncate">{breadcrumb}</div>
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <form onSubmit={handleQuickTrack} className="hidden md:flex items-center relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={quickTrack}
                onChange={(e) => setQuickTrack(e.target.value)}
                placeholder="Track CMP-2026-..."
                aria-label="Quick track complaint by ID"
                className="w-48 pl-9 pr-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
              />
            </form>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((o) => !o)}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-mono font-bold text-white bg-blue-700 rounded-full tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setBellOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">Notifications</span>
                      <button
                        type="button"
                        onClick={() => {
                          setBellOpen(false);
                          onNavigate('notifications');
                        }}
                        className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                      >
                        View all
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.slice(0, 5).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.read) onMarkNotificationRead(n.id);
                              setBellOpen(false);
                              onNavigate('complaint-detail', n.complaintId);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                              !n.read ? 'bg-blue-50/40' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 truncate">
                                {n.title}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400 shrink-0">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {user.role === 'user' && (
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>New Complaint</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
