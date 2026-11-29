import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, Input, Select, SegmentedControl } from './ui/Primitives';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    demoAccounts,
    loginDemo,
    loginWithPassword,
    registerAccount,
    locale,
  } = useApp();

  const [mode, setMode] = useState<'demo' | 'login' | 'register'>('demo');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [classLevel, setClassLevel] = useState<11 | 12>(12);
  const [schoolName, setSchoolName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!authModalOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginWithPassword(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await registerAccount({ email, fullName, password, role, classLevel, schoolName });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-semibold">
              {locale === 'ta' ? 'ChemVerse கணக்கு உள்நுழைவு' : 'Sign In to ChemVerse'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {locale === 'ta'
                ? 'ஆசிரியர், மாணவர் அல்லது நிர்வாகி பணியிடத்தை அணுகவும்'
                : 'Access Teacher Studio, Student Classrooms, Lab Notebook & Admin Controls'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <SegmentedControl
            value={mode}
            onChange={(v) => {
              setMode(v);
              setError(null);
            }}
            options={[
              { value: 'demo', label: locale === 'ta' ? 'மாதிரி கணக்குகள்' : 'Quick Demo Roles' },
              { value: 'login', label: locale === 'ta' ? 'உள்நுழை' : 'Email Sign In' },
              { value: 'register', label: locale === 'ta' ? 'புதிய கணக்கு' : 'Register' },
            ]}
          />
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        {mode === 'demo' && (
          <div className="mt-4 space-y-2.5">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Select a pre-seeded Higher Secondary profile to explore classes, assignments, grading, and curriculum governance immediately:
            </p>
            {demoAccounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{acc.fullName}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {acc.role.toUpperCase()} · {acc.email}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    setError(null);
                    try {
                      await loginDemo(acc.id);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Unable to sign in.');
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  Enter
                </Button>
              </div>
            ))}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@school.edu.in"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <Input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Dharshini"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Role
                </label>
                <Select value={role} onChange={(e) => setRole(e.target.value as 'student' | 'teacher')}>
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@school.edu.in"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password (min 6 chars)
                </label>
                <Input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {role === 'student' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Class
                  </label>
                  <Select
                    value={String(classLevel)}
                    onChange={(e) => setClassLevel(Number(e.target.value) as 11 | 12)}
                  >
                    <option value="11">Class 11</option>
                    <option value="12">Class 12</option>
                  </Select>
                </div>
              )}
              <div className={role === 'teacher' ? 'sm:col-span-2' : ''}>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  School Name (optional)
                </label>
                <Input
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Higher Secondary School"
                />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
