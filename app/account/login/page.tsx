import { Suspense } from 'react'
import { AuthForm } from '@/components/account/auth-form'
export const metadata = { title: 'Sign in' }
export default function LoginPage() { return <Suspense fallback={<p className="shell py-16">Loading sign-in…</p>}><AuthForm /></Suspense> }
