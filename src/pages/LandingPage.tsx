import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Droplets,
  HelpCircle,
  MapPin,
  Search,
  ShieldAlert,
  Trash2,
  Wifi,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import type { PublicTrackedComplaint, PublicUser } from '../types/domain';
import { formatDateTime, PriorityTag, StatusTag } from '../components/StatusBadge';

export type AppRoute =
  | 'landing'
  | 'about'
  | 'login'
  | 'register'
  | 'track'
  | 'dashboard'
  | 'submit'
  | 'my-complaints'
  | 'complaint-detail'
  | 'notifications'
  | 'profile'
  | 'admin-dashboard'
  | 'admin-complaints'
  | 'admin-departments'
  | 'admin-reports'
  | 'admin-feedback';

interface LandingPageProps {
  user: PublicUser | null;
  onNavigate: (route: AppRoute, param?: string) => void;
}

const CATEGORY_ITEMS = [
  {
    name: 'Water Supply',
    desc: 'Pipe bursts, valve leaks, drainage blocks, and low pressure.',
    Icon: Droplets,
  },
  {
    name: 'Electricity',
    desc: 'Power outages, streetlight faults, tripping breakers, and wiring.',
    Icon: Zap,
  },
  {
    name: 'Roads & Infrastructure',
    desc: 'Potholes, broken curbs, walkway cracks, and signage.',
    Icon: MapPin,
  },
  {
    name: 'Sanitation & Garbage',
    desc: 'Overflowing bins, missed pickups, and hygiene hazards.',
    Icon: Trash2,
  },
  {
    name: 'College Facilities',
    desc: 'Classrooms, labs, projectors, HVAC, and hostel maintenance.',
    Icon: Building2,
  },
  {
    name: 'Internet & Wi-Fi',
    desc: 'Access point drops, dead zones, and campus switch faults.',
    Icon: Wifi,
  },
  {
    name: 'Public Safety',
    desc: 'Turnstiles, perimeter lighting, fire exits, and security desks.',
    Icon: ShieldAlert,
  },
  {
    name: 'Other',
    desc: 'General administrative requests and cross-department issues.',
    Icon: HelpCircle,
  },
];

const WORKFLOW_STAGES = [
  { step: '01', name: 'Submitted', note: 'Unique tracking ID issued instantly' },
  { step: '02', name: 'Under Review', note: 'Operations desk validates priority & SLA' },
  { step: '03', name: 'Assigned', note: 'Routed to department & field technician' },
  { step: '04', name: 'In Progress', note: 'Active on-site repair with audit notes' },
  { step: '05', name: 'Resolved', note: 'Fix documented; citizen feedback invited' },
  { step: '06', name: 'Closed', note: 'Verified completion or reopened if needed' },
];

export function PublicHeader({
  user,
  activeRoute,
  onNavigate,
}: {
  user: PublicUser | null;
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute, param?: string) => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Smart Complaint
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('track')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'track' ? 'text-blue-700 underline underline-offset-4' : ''
            }`}
          >
            Track Issue
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('landing');
              window.setTimeout(() => {
                document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' });
              }, 60);
            }}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'about' ? 'text-blue-700 underline underline-offset-4' : ''
            }`}
          >
            About & Business
          </button>
          <button
            type="button"
            onClick={() => onNavigate(user ? (user.role === 'admin' ? 'admin-dashboard' : 'dashboard') : 'register')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? 'Workspace' : 'Create Account'}
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() =>
              onNavigate(user ? (user.role === 'admin' ? 'admin-dashboard' : 'dashboard') : 'login')
            }
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? 'Open Dashboard' : 'Sign In'}
          </button>
        </div>
      </div>
    </header>
  );
}

export function LandingPage({ user, onNavigate }: LandingPageProps) {
  const [trackCode, setTrackCode] = useState('CMP-2026-0001');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedResult, setTrackedResult] = useState<PublicTrackedComplaint | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackCode.trim()) {
      setTrackError('Enter a valid complaint tracking ID (e.g. CMP-2026-0001).');
      return;
    }
    setTrackingLoading(true);
    setTrackError('');
    try {
      const res = await api.trackByCode(trackCode);
      setTrackedResult(res.complaint);
    } catch (err) {
      setTrackedResult(null);
      setTrackError(err instanceof Error ? err.message : 'Unable to find complaint.');
    } finally {
      setTrackingLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader user={user} activeRoute="landing" onNavigate={onNavigate} />

      <main className="flex-1">
        {/* Hero Split */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-wide text-blue-700 mb-3">
                  Civic & Campus Operations Platform
                </p>
                <h1
                  className="text-slate-900 font-bold tracking-tight leading-[1.12] [text-wrap:balance]"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)' }}
                >
                  Report, route, and resolve facility issues with full transparency.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Smart Complaint Management System gives students, residents, and employees a single
                  portal to submit issues with photo evidence, receive a live tracking ID, and monitor
                  every resolution step across departments.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate(user ? 'submit' : 'login')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Submit a Complaint</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Entrepreneurship Overview</span>
                  </button>
                </div>

                <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-3 gap-6 max-w-lg">
                  <div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">8</div>
                    <div className="text-xs text-slate-500 mt-0.5">Issue Categories</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">6-Step</div>
                    <div className="text-xs text-slate-500 mt-0.5">Audited Workflow</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">24h</div>
                    <div className="text-xs text-slate-500 mt-0.5">Target SLA Window</div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[280px] lg:min-h-[420px]">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_civic_campus_1796101035755.jpg"
                      alt="Modern civic and university campus courtyard managed by Smart Complaint Management System"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-blue-50 to-slate-100">
                      <Building2 className="w-12 h-12 text-blue-700 mb-3" />
                      <p className="text-sm font-semibold text-slate-800">
                        Institutional & Civic Infrastructure Portal
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Instant Complaint Tracker Strip */}
            <div className="mt-12 bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Track a Complaint Status
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Enter your unique tracking ID (for example <span className="font-mono">CMP-2026-0001</span> or <span className="font-mono">CMP-2026-0002</span>) to view live progress.
                  </p>
                </div>

                <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[440px]">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={trackCode}
                      onChange={(e) => setTrackCode(e.target.value)}
                      placeholder="Enter Complaint ID (e.g. CMP-2026-0001)"
                      aria-label="Complaint Tracking ID"
                      className="w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={trackingLoading}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {trackingLoading ? 'Searching...' : 'Track Status'}
                  </button>
                </form>
              </div>

              {trackError && (
                <p className="mt-3 text-sm text-red-700 font-medium">{trackError}</p>
              )}

              {trackedResult && (
                <div className="mt-5 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold text-blue-700">
                        {trackedResult.complaintCode}
                      </span>
                      <StatusTag status={trackedResult.status} />
                      <PriorityTag priority={trackedResult.priority} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{trackedResult.title}</p>
                    <p className="text-xs text-slate-500">
                      {trackedResult.category} · {trackedResult.location} · Updated{' '}
                      <span className="tabular-nums">{formatDateTime(trackedResult.updatedAt)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('track', trackedResult.complaintCode)}
                    className="px-4 py-2 text-sm font-medium text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    View Full Timeline
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Categories */}
        <section id="categories-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Eight structured issue categories
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Every submission is categorized at intake so operations teams can assign the right
              specialist department and service-level target without manual back-and-forth.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CATEGORY_ITEMS.map(({ name, desc, Icon }) => (
              <div
                key={name}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <Icon className="w-5 h-5 text-blue-700 mb-3" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-900">{name}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Audited Workflow */}
        <section className="bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Complete complaint lifecycle accountability
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Every status transition logs the previous state, new state, timestamp, and
                responsible actor. Resolved issues can be rated or reopened if the fix falls short.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
              {WORKFLOW_STAGES.map((stage) => (
                <div
                  key={stage.step}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4"
                >
                  <div className="text-xs font-mono font-semibold text-blue-700 mb-1.5">
                    {stage.step}
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{stage.name}</div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{stage.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Ready to launch banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-slate-900 rounded-xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                Try the live User and Admin demonstration portals
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Explore real complaint submission, department assignment, SLA overdue monitoring,
                CSV exports, and feedback analytics using the built-in presentation accounts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-5 py-2.5 text-sm font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                Sign In to Demo
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="px-5 py-2.5 text-sm font-semibold text-white border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Business Model
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-medium text-slate-700">
            Smart Complaint Management System · Entrepreneurship Development Project
          </p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => onNavigate('track')} className="hover:text-slate-900 cursor-pointer">
              Track Complaint
            </button>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-slate-900 cursor-pointer">
              About & Pricing
            </button>
            <button type="button" onClick={() => onNavigate('login')} className="hover:text-slate-900 cursor-pointer">
              Portal Login
            </button>
            <button type="button" onClick={() => onNavigate('register')} className="hover:text-slate-900 cursor-pointer">
              Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
