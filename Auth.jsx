import { useState } from 'react';
import { Link, useNavigate, useLocation, useParams, Navigate } from 'react-router-dom';
import { Check, Circle } from 'lucide-react';
import { api } from '../api';
import { useAuth, useToast } from '../context';
import { ErrorNote } from '../components/ui';

const RULES = [['At least 8 characters', p => p.length >= 8], ['An uppercase letter', p => /[A-Z]/.test(p)], ['A lowercase letter', p => /[a-z]/.test(p)], ['A number', p => /\d/.test(p)]];
const Shell = ({ title, children, foot }) => <div className="container-x flex justify-center py-12"><div className="w-full max-w-md"><h1 className="mb-6 text-3xl sm:text-4xl">{title}</h1><div className="space-y-4 rounded-sm bg-white p-6">{children}</div><p className="mt-4 text-center text-sm">{foot}</p></div></div>;
const Rules = ({ pw }) => <ul className="space-y-1 text-xs" aria-label="Password requirements">{RULES.map(([l, t]) => <li key={l} className={`flex items-center gap-1.5 ${t(pw) ? 'text-emerald-700' : 'text-ink/60'}`}>{t(pw) ? <Check size={12} /> : <Circle size={12} />}{l}</li>)}</ul>;

function useAuthForm(action) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false); const nav = useNavigate(); const loc = useLocation(); const toast = useToast();
  const run = async (fn, msg) => { setErr(''); setBusy(true); try { const r = await fn(); if (msg) toast(msg); action?.(r, nav, loc); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return { err, busy, run };
}
const back = (_, nav, loc) => nav(loc.state?.from || '/', { replace: true });

export function Login() {
  const { user, login } = useAuth(); const [email, setEmail] = useState(''), [pw, setPw] = useState(''); const { err, busy, run } = useAuthForm(back); const loc = useLocation();
  if (user) return <Navigate to={loc.state?.from || '/'} replace />;
  return <Shell title="Log in" foot={<>New here? <Link to="/register" state={loc.state} className="font-medium underline">Create an account</Link></>}>
    <form onSubmit={e => { e.preventDefault(); run(() => login(email, pw)); }} className="space-y-4">{err && <ErrorNote>{err}</ErrorNote>}
      <label className="block text-sm">Email<input className="input mt-1" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="block text-sm">Password<input className="input mt-1" type="password" autoComplete="current-password" required value={pw} onChange={e => setPw(e.target.value)} /></label>
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button><Link to="/forgot-password" className="block text-center text-sm underline">Forgot your password?</Link></form></Shell>;
}
export function Register() {
  const { user, register } = useAuth(); const [name, setName] = useState(''), [email, setEmail] = useState(''), [pw, setPw] = useState(''); const { err, busy, run } = useAuthForm(back); const loc = useLocation();
  if (user) return <Navigate to="/" replace />;
  const ok = RULES.every(([, t]) => t(pw));
  return <Shell title="Create your account" foot={<>Already have an account? <Link to="/login" state={loc.state} className="font-medium underline">Log in</Link></>}>
    <form onSubmit={e => { e.preventDefault(); if (ok) run(() => register(name, email, pw), 'Welcome to Shopifya'); }} className="space-y-4">{err && <ErrorNote>{err}</ErrorNote>}
      <label className="block text-sm">Full name<input className="input mt-1" autoComplete="name" required value={name} onChange={e => setName(e.target.value)} /></label>
      <label className="block text-sm">Email<input className="input mt-1" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="block text-sm">Password<input className="input mt-1" type="password" autoComplete="new-password" required value={pw} onChange={e => setPw(e.target.value)} /></label><Rules pw={pw} />
      <button className="btn-primary w-full" disabled={busy || !ok}>{busy ? 'Creating account…' : 'Create account'}</button></form></Shell>;
}
export function Forgot() {
  const [email, setEmail] = useState(''), [done, setDone] = useState(''); const { err, busy, run } = useAuthForm();
  return <Shell title="Reset your password" foot={<Link to="/login" className="underline">Back to log in</Link>}>
    {done ? <p className="text-sm">{done}</p> : <form onSubmit={e => { e.preventDefault(); run(async () => setDone((await api('/auth/forgot-password', { method: 'POST', body: { email }, auth: false })).message)); }} className="space-y-4">{err && <ErrorNote>{err}</ErrorNote>}
      <p className="text-sm">Enter your email and we’ll send a link to set a new password.</p><label className="block text-sm">Email<input className="input mt-1" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><button className="btn-primary w-full" disabled={busy}>Send reset link</button></form>}</Shell>;
}
export function Reset() {
  const { token } = useParams(); const [pw, setPw] = useState(''); const { err, busy, run } = useAuthForm((_, nav) => nav('/login', { replace: true }));
  const ok = RULES.every(([, t]) => t(pw));
  return <Shell title="Choose a new password"><form onSubmit={e => { e.preventDefault(); if (ok) run(() => api(`/auth/reset-password/${token}`, { method: 'POST', body: { password: pw }, auth: false }), 'Password updated. Log in with it now.'); }} className="space-y-4">{err && <ErrorNote>{err}</ErrorNote>}
    <label className="block text-sm">New password<input className="input mt-1" type="password" autoComplete="new-password" required value={pw} onChange={e => setPw(e.target.value)} /></label><Rules pw={pw} /><button className="btn-primary w-full" disabled={busy || !ok}>Update password</button></form></Shell>;
}
