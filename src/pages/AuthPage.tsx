import React, { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { inputBaseClass, labelBaseClass, primaryButtonClass } from '../components/ui/Styles.ts';

interface AuthPageProps {
  mode: 'login' | 'register';
  onSwitchMode: (mode: 'login' | 'register') => void;
  onBackHome: () => void;
  onAuthenticated: () => void;
}

export function AuthPage({ mode, onSwitchMode, onBackHome, onAuthenticated }: AuthPageProps) {
  const { login, register, loginDemo } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({ name: name.trim(), email: email.trim(), password, title: title.trim() });
      }
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setBusy(true);
    try {
      await loginDemo();
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open demo workspace.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f5ef] dark:bg-[#0e1713] flex flex-col">
      <div className="max-w-7xl w-full mx-auto px-6 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm text-[#3a403c] dark:text-[#b4c4ba] hover:text-[#122c20] dark:hover:text-[#f7f5ef] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to ClientSphere
        </button>
        <span className="font-[var(--font-display)] text-lg text-[#122c20] dark:text-[#ecebe6]">
          ClientSphere
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md bg-white dark:bg-[#14211b] border border-[#ddd6c7] dark:border-[#2a3c33] rounded-xl p-8">
          <h1 className="font-[var(--font-display)] text-3xl text-[#122c20] dark:text-[#ecebe6]">
            {mode === 'login' ? 'Sign in to workspace' : 'Create your account'}
          </h1>
          <p className="mt-2 text-sm text-[#5f6661] dark:text-[#9eb0a5]">
            {mode === 'login'
              ? 'Access your leads, pipeline, contacts, and analytics.'
              : 'Start organizing customers and deals in under a minute.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {mode === 'register' && (
              <>
                <div>
                  <label className={labelBaseClass} htmlFor="auth-name">Full Name</label>
                  <input id="auth-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Elena Vance" className={inputBaseClass} autoComplete="name" />
                </div>
                <div>
                  <label className={labelBaseClass} htmlFor="auth-title">Role / Title (optional)</label>
                  <input id="auth-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sales Director" className={inputBaseClass} />
                </div>
              </>
            )}

            <div>
              <label className={labelBaseClass} htmlFor="auth-email">Work Email</label>
              <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className={inputBaseClass} autoComplete="email" />
            </div>

            <div>
              <label className={labelBaseClass} htmlFor="auth-password">Password</label>
              <input id="auth-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'} className={inputBaseClass} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </div>

            {error && (
              <p role="alert" className="text-sm text-[#9e2a2b] dark:text-[#f29696] bg-[#fef2f2] dark:bg-[#2c1919] border border-[#f5c2c2] dark:border-[#5f2a2a] rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className={`${primaryButtonClass} w-full py-2.5`}>
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Workspace Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-[#ece7dc] dark:border-[#24342c] space-y-3">
            <button
              type="button"
              onClick={handleDemo}
              disabled={busy}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#183a2b] dark:text-[#a8d5be] bg-[#f7f5ef] dark:bg-[#1a2b23] border border-[#d6cfc0] dark:border-[#2e4339] hover:bg-[#ece7dc] dark:hover:bg-[#22362d] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              Explore Demo Workspace
            </button>
            <p className="text-center text-sm text-[#5f6661] dark:text-[#9eb0a5]">
              {mode === 'login' ? (
                <>
                  New to ClientSphere?{' '}
                  <button type="button" onClick={() => { setError(''); onSwitchMode('register'); }} className="font-medium text-[#183a2b] dark:text-[#7ed3a8] hover:underline cursor-pointer">
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button type="button" onClick={() => { setError(''); onSwitchMode('login'); }} className="font-medium text-[#183a2b] dark:text-[#7ed3a8] hover:underline cursor-pointer">
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
