import Link from 'next/link'
export default function NotFound() {
  return (
    <div className="shell py-20">
      <p className="text-xs font-semibold text-accent-dark">404 / NOT FOUND</p>
      <h1 className="mt-3 font-display text-4xl font-bold text-primary">
        This page isn’t in the collection.
      </h1>
      <p className="my-5 text-ink-muted">Try the catalog or open your account to find an order.</p>
      <Link className="btn-primary" href="/search">
        Browse the collection
      </Link>
    </div>
  )
}
