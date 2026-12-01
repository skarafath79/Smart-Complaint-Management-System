import { ArrowRight, Building, Check, GraduationCap, Hospital, Landmark, Briefcase } from 'lucide-react';
import type { PublicUser } from '../types/domain';
import { PublicHeader } from './LandingPage';
import type { AppRoute } from './LandingPage';

interface AboutPageProps {
  user: PublicUser | null;
  onNavigate: (route: AppRoute, param?: string) => void;
}

const TARGET_SEGMENTS = [
  {
    name: 'Colleges & Universities',
    Icon: GraduationCap,
    problem: 'Fragmented emails and paper registers for hostel, lab, Wi-Fi, and campus repairs.',
    outcome: 'Centralizes student & faculty tickets with automated routing to estate and IT teams.',
  },
  {
    name: 'Apartments & Housing Societies',
    Icon: Building,
    problem: 'Unresolved plumbing, elevator, and sanitation complaints lost in chat groups.',
    outcome: 'Gives residents unique tracking IDs and committee treasurers measurable vendor SLAs.',
  },
  {
    name: 'Municipalities & Civic Bodies',
    Icon: Landmark,
    problem: 'Low citizen visibility on pothole, water supply, and streetlight repair queues.',
    outcome: 'Public tracking IDs, photographic proof, and ward-level resolution metrics.',
  },
  {
    name: 'Offices & Enterprises',
    Icon: Briefcase,
    problem: 'Facilities and workplace operations requests lack escalation alerts.',
    outcome: 'Role-based ticketing with SLA countdowns and CSV audit exports.',
  },
  {
    name: 'Hospitals & Healthcare Campuses',
    Icon: Hospital,
    problem: 'Critical utilities, sanitation, and safety faults require sub-hour accountability.',
    outcome: 'Urgent priority escalation and strict department-level turnaround reporting.',
  },
];

const PRICING_TIERS = [
  {
    audience: 'For small societies & departments',
    name: 'Starter Plan',
    price: '$49',
    cadence: 'per month · billed annually ($59 monthly)',
    limits: [
      'Up to 500 active users / residents',
      '3 department queues & staff rosters',
      'Image attachments & unique tracking IDs',
      'Email & in-app status notifications',
    ],
  },
  {
    audience: 'For colleges, hospitals & mid-size orgs',
    name: 'Institution Pro',
    price: '$179',
    cadence: 'per month · billed annually ($219 monthly)',
    highlighted: true,
    limits: [
      'Up to 5,000 students, staff, or citizens',
      'Unlimited departments & SLA escalation rules',
      'Premium analytics dashboard & CSV reporting',
      'Feedback ratings & reopen accountability',
    ],
  },
  {
    audience: 'For municipalities & multi-campus groups',
    name: 'Custom Enterprise',
    price: 'Custom',
    cadence: 'Annual institutional license',
    limits: [
      'Unlimited users & multi-tenant campuses',
      'Dedicated cloud deployment & custom domain',
      'ERP / SSO integration & custom SLA matrices',
      'Priority onboarding & quarterly executive reviews',
    ],
  },
];

export function AboutPage({ user, onNavigate }: AboutPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader user={user} activeRoute="about" onNavigate={onNavigate} />

      <main className="flex-1">
        {/* Business Thesis */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wide text-blue-700 mb-3">
                Entrepreneurship Development Project
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Turning fragmented facility complaints into an accountable, measurable service workflow.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
                Organizations lose hours every week to lost emails, untracked WhatsApp messages, and
                unmonitored paper registers. Smart Complaint Management System provides a structured,
                audit-ready B2B SaaS platform connecting end users directly with maintenance
                departments.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                <div className="text-xs font-mono font-semibold text-blue-700 mb-2">01. Problem</div>
                <h2 className="text-base font-semibold text-slate-900">Zero visibility after reporting</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Students and residents rarely know which department owns their issue or when it
                  will be fixed, leading to duplicate complaints and distrust.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                <div className="text-xs font-mono font-semibold text-blue-700 mb-2">02. Solution</div>
                <h2 className="text-base font-semibold text-slate-900">End-to-end SLA & audit trail</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Instant tracking IDs, photo uploads, department assignment, overdue alerts, reopen
                  controls, and post-resolution CSAT ratings in one unified portal.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                <div className="text-xs font-mono font-semibold text-blue-700 mb-2">03. Viability</div>
                <h2 className="text-base font-semibold text-slate-900">Predictable SaaS & licensing</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  High retention institutional subscriptions backed by premium analytics add-ons and
                  custom white-label deployments for large civic bodies.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Target Customers */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Target customer segments
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Built for any facility-intensive organization that serves students, residents,
              employees, or the general public.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {TARGET_SEGMENTS.map(({ name, Icon, problem, outcome }) => (
              <div key={name} className="bg-white border border-slate-200 rounded-xl p-6">
                <Icon className="w-5 h-5 text-blue-700 mb-3" aria-hidden="true" />
                <h3 className="text-base font-semibold text-slate-900">{name}</h3>
                <p className="mt-2 text-xs font-medium text-slate-500">Pain Point</p>
                <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">{problem}</p>
                <p className="mt-3 text-xs font-medium text-blue-700">Platform Value</p>
                <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">{outcome}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Revenue Model & Pricing */}
        <section className="bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Revenue model & institutional pricing
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Four complementary revenue streams: recurring monthly/yearly SaaS subscriptions,
                institution-sized seat tiers, premium SLA analytics packs, and custom enterprise
                deployments.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={`rounded-xl p-6 flex flex-col justify-between border ${
                    tier.highlighted
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-900 border-slate-200'
                  }`}
                >
                  <div>
                    <p
                      className={`text-xs font-medium ${
                        tier.highlighted ? 'text-blue-300' : 'text-blue-700'
                      }`}
                    >
                      {tier.audience}
                    </p>
                    <h3 className="text-xl font-bold mt-1">{tier.name}</h3>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-3xl font-bold font-mono tabular-nums">{tier.price}</span>
                    </div>
                    <p
                      className={`text-xs mt-1 ${
                        tier.highlighted ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {tier.cadence}
                    </p>

                    <ul className="mt-6 space-y-2.5 border-t pt-5 border-slate-200/20">
                      {tier.limits.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm">
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              tier.highlighted ? 'text-blue-400' : 'text-blue-700'
                            }`}
                          />
                          <span className={tier.highlighted ? 'text-slate-200' : 'text-slate-700'}>
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(user ? 'dashboard' : 'login')}
                    className={`mt-8 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      tier.highlighted
                        ? 'bg-blue-600 text-white hover:bg-blue-500'
                        : 'bg-white text-slate-900 border border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <span>Launch Live Demo</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
