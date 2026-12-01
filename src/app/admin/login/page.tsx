'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError, saveAdminToken, saveAdminProfile } from '@/lib/api';

type LoginResponse = {
  accessToken: string;
  expiresIn: number;
  admin: { id: string; email: string; role: string; countryCodes: string[] };
};

export default function PlatformAdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post<LoginResponse>('/admin/auth/login', {
        email: email.trim(),
        password,
        totpCode: totpCode.replace(/\s/g, ''),
      }, { auth: false });
      saveAdminToken(response.accessToken);
      saveAdminProfile(response.admin);
      if (response.admin.role === 'AUDITOR') router.replace('/admin/audit');
      else if (response.admin.role === 'MERCHANT_REVIEWER') router.replace('/admin/verification');
      else router.replace('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-canvas px-5 py-12">
    <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">OmniCommerce</p>
      <h1 className="mt-3 font-display text-2xl font-semibold text-text">Platform administration</h1>
      <p className="mt-2 text-sm leading-6 text-text-muted">Sign in with your administrator account and the current code from your authenticator app.</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <label className="block"><span className="label">Administrator email</span><input className="input" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
        <label className="block"><span className="label">Password</span><input className="input" type="password" autoComplete="current-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)} /></label>
        <label className="block"><span className="label">Authenticator code</span><input className="input tracking-[0.35em]" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="000000" value={totpCode} onChange={e=>setTotpCode(e.target.value.replace(/\D/g,'').slice(0,6))} /></label>
        {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in securely'}</button>
      </form>
      <p className="mt-5 text-xs leading-5 text-text-faint">Administrator sessions expire after 15 minutes. Never share your password or authenticator code.</p>
    </section>
  </main>;
}
