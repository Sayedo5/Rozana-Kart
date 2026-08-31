'use client'

import { Search } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

export function SearchBar({
  className,
  autoFocus = false,
  onSubmitted,
}: {
  className?: string
  autoFocus?: boolean
  onSubmitted?: () => void
}) {
  const router = useRouter()
  const params = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')

  // Keep the field in step when the user navigates between search results.
  useEffect(() => {
    setQuery(params.get('q') ?? '')
  }, [params])

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        const trimmed = query.trim()
        if (!trimmed) return
        router.push(`/search?q=${encodeURIComponent(trimmed)}`)
        onSubmitted?.()
      }}
      className={`relative ${className ?? ''}`}
    >
      <label htmlFor="site-search" className="sr-only">
        Search products
      </label>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
        aria-hidden="true"
      />
      <input
        id="site-search"
        type="search"
        value={query}
        autoFocus={autoFocus}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search kurtas, lawn suits…"
        className="field pl-10 pr-[6.25rem]"
      />
      <button
        type="submit"
        className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-md bg-primary px-3.5 text-sm
                   font-semibold text-white transition-colors hover:bg-primary-dark"
      >
        Search
      </button>
    </form>
  )
}
