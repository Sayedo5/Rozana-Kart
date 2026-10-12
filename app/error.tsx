'use client'
import Link from 'next/link'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="shell py-20">
      <div className="max-w-lg rounded-card border border-line bg-white p-8">
        <h1 className="font-display text-3xl font-bold text-primary">Something didn’t load.</h1>
        <p className="my-4 text-ink-muted">
          Please retry. Your cart stays on this device; orders are only confirmed after they are
          saved.
        </p>
        <button className="btn-primary" onClick={reset}>
          Try again
        </button>
        <Link className="btn-ghost ml-2" href="/">
          Back to the store
        </Link>
      </div>
    </section>
  )
}
