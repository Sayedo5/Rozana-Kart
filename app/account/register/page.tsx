import { Suspense } from 'react'
import { AuthForm } from '@/components/account/auth-form'
export const metadata = { title: 'Create an account' }
export default function RegisterPage() { return <Suspense fallback={<p className="shell py-16">Loading registration…</p>}><AuthForm register /></Suspense> }
