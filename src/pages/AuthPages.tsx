import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, User } from 'lucide-react';
import { api } from '../lib/api';
import type { PublicUser } from '../types/domain';
import { PublicHeader } from './LandingPage';
import type { AppRoute } from './LandingPage';

interface AuthPageProps {
  onSuccess: (user: PublicUser) => void;
  onNavigate: (route: AppRoute) => void;
}

export function LoginPage({ onSuccess, onNavigate }: AuthPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submitCredentials = async (targetEmail: string, targetPassword: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.login(targetEmail, targetPassword);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    await submitCredentials(email.trim(), password);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader user={null} activeRoute="login" onNavigate={onNavigate} />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Sign in to Smart Complaint
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Access your complaint dashboard or administrator console.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@organization.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Presentation Demo Credentials */}
          <div className="mt-7 pt-6 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-3">
              <KeyRound className="w-3.5 h-3.5 text-blue-700" />
              <span>Presentation Demo Accounts</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail('user@smartcomplaint.com');
                  setPassword('User123!');
                  void submitCredentials('user@smartcomplaint.com', 'User123!');
                }}
                className="flex flex-col items-start p-3 text-left bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50/40 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <User className="w-3.5 h-3.5 text-blue-700" />
                  Demo User
                </span>
                <span className="text-[11px] font-mono text-slate-500 mt-1 truncate w-full">
                  user@smartcomplaint.com
                </span>
                <span className="text-[11px] font-mono text-slate-500">User123!</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail('admin@smartcomplaint.com');
                  setPassword('Admin123!');
                  void submitCredentials('admin@smartcomplaint.com', 'Admin123!');
                }}
                className="flex flex-col items-start p-3 text-left bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50/40 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                  Demo Admin
                </span>
                <span className="text-[11px] font-mono text-slate-500 mt-1 truncate w-full">
                  admin@smartcomplaint.com
                </span>
                <span className="text-[11px] font-mono text-slate-500">Admin123!</span>
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            New resident or student?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Create an account
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}

export function RegisterPage({ onSuccess, onNavigate }: AuthPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        organization: organization.trim() || 'Campus / Community Member',
        password,
      });
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicHeader user={null} activeRoute="register" onNavigate={onNavigate} />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Create your account
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Register to submit issues, receive tracking IDs, and monitor resolutions.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98000 00000"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="reg-org" className="block text-sm font-medium text-slate-700 mb-1.5">
                Department / Block / Society
              </label>
              <input
                id="reg-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g. Engineering Block B / Maple Apartments"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-pass" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password *
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Confirm Password *
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Sign in
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
