'use client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { FormEvent, useState } from 'react'
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { request } from '@/lib/client-api'
import { useAuth } from '@/lib/auth-context'
export function AuthForm({ register = false }: { register?: boolean }) {
  const router = useRouter(), params = useSearchParams(), { refresh } = useAuth()
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [show, setShow] = useState(false)
  const rawNext = params.get('next') ?? '/account'
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.includes('\\') ? rawNext : '/account'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    try { await request(`/api/auth/${register ? 'register' : 'login'}`, Object.fromEntries(form)); await refresh(); router.replace(next); router.refresh() }
    catch (e) { setError(e instanceof Error ? e.message : 'Please try again.') } finally { setBusy(false) }
  }
  return <div className="shell py-10 sm:py-16"><div className="auth-layout">
    <section className="auth-story"><span className="eyebrow">YOUR EVERYDAY, SIMPLIFIED</span><h1>{register ? 'Make yourself at home.' : 'Good to see you again.'}</h1><p>Your favourites, your orders and your next great find. All in one place.</p><div className="auth-story-image" /><p className="flex items-center gap-2 text-sm"><ShieldCheck size={18} /> Secure sign-in · Private order history</p></section>
    <form onSubmit={submit} className="auth-panel"><span className="eyebrow text-accent-dark">ROZANA KART ACCOUNT</span><h2 className="mt-3 text-3xl font-bold text-primary">{register ? 'Create your account' : 'Welcome back'}</h2><p className="mt-2 text-sm text-ink-muted">{register ? 'A few details and you’re ready to shop.' : 'Sign in to continue shopping.'}</p>
      {error && <p role="alert" className="notice-error mt-5">{error}</p>}
      {register && <label className="mt-6 block text-sm font-semibold">Full name<input name="name" autoComplete="name" required minLength={2} maxLength={80} className="field mt-2" /></label>}
      <label className="mt-5 block text-sm font-semibold">Email address<input name="email" type="email" autoComplete="email" required maxLength={200} className="field mt-2" /></label>
      <label htmlFor="account-password" className="mt-5 block text-sm font-semibold">Password</label><div className="relative mt-2"><input id="account-password" name="password" type={show ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 12 : 1} maxLength={128} className="field pr-12" /><button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-2 top-1 flex h-10 w-10 items-center justify-center">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
      {register && <p className="mt-2 text-xs text-ink-muted">Use at least 12 characters. Your password is stored as a secure hash.</p>}
      <button disabled={busy} className="btn-primary mt-7 w-full">{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}<ArrowRight size={17} /></button>
      <p className="mt-6 text-center text-sm">{register ? 'Already have an account?' : 'New to Rozana Kart?'} <Link className="font-semibold text-primary underline underline-offset-4" href={`/account/${register ? 'login' : 'register'}?next=${encodeURIComponent(next)}`}>{register ? 'Sign in' : 'Create account'}</Link></p><Link href="/" className="mt-5 block text-center text-sm text-ink-muted">← Back to shopping</Link>
    </form></div></div>
}
