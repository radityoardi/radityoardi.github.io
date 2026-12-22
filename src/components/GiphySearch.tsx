import React, { useEffect, useRef, useState } from 'react'

type GifItem = {
  id: string
  title: string
  url: string
  username?: string
}

const PINNED_SEARCH_STORAGE_KEY = 'giphy-pinned-searches'

function readPinnedSearches(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_SEARCH_STORAGE_KEY)
    if (!raw) return []
    return raw
      .split('|')
      .map((term) => term.trim())
      .filter(Boolean)
  } catch {
    return []
  }
}

function writePinnedSearches(terms: string[]) {
  const value = terms.join('|')
  try {
    localStorage.setItem(PINNED_SEARCH_STORAGE_KEY, value)
  } catch {
    // ignore storage issues in restricted browsers
  }

  try {
    document.cookie = `giphyPinnedSearches=${encodeURIComponent(value)}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`
  } catch {
    // ignore cookie issues in restricted browsers
  }
}

type GiphySearchProps = {
  initialQuery?: string
}

export default function GiphySearch({ initialQuery = '' }: GiphySearchProps) {
  const normalizedInitialQuery = initialQuery.trim()
  const [query, setQuery] = useState(normalizedInitialQuery)
  const [results, setResults] = useState<GifItem[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pinnedSearches, setPinnedSearches] = useState<string[]>(() => readPinnedSearches())
  const [selectedPinned, setSelectedPinned] = useState<string | null>(null)
  const loadMoreRef = useRef<HTMLDivElement | null>(null)
  const requestVersionRef = useRef(0)
  const requestInFlightRef = useRef(false)
  const nextOffsetRef = useRef(0)
  const activeQueryRef = useRef('')

  const apiKey = (import.meta as any).env.VITE_GIPHY_APIKEY as string | undefined

  useEffect(() => {
    setQuery(normalizedInitialQuery)
    setSelectedPinned(null)
    startSearch(normalizedInitialQuery)
  }, [normalizedInitialQuery])

  useEffect(() => {
    const cleanQuery = query.trim()
    if (cleanQuery === activeQueryRef.current) return

    const requestVersion = ++requestVersionRef.current
    requestInFlightRef.current = false
    activeQueryRef.current = cleanQuery
    nextOffsetRef.current = 0

    if (!cleanQuery) {
      setResults([])
      setLoading(false)
      setLoadingMore(false)
      setHasMore(false)
      setError(null)
      return
    }

    const id = setTimeout(() => {
      fetchResults(cleanQuery, 0, false, requestVersion)
    }, 350)

    return () => clearTimeout(id)
  }, [query])

  async function fetchResults(q: string, offset: number, append: boolean, requestVersion: number) {
    if (!apiKey) {
      setResults([])
      setHasMore(false)
      setError('GIPHY API key not configured. Set VITE_GIPHY_APIKEY.')
      return
    }

    if (requestVersion !== requestVersionRef.current || requestInFlightRef.current) return

    requestInFlightRef.current = true
    if (append) setLoadingMore(true)
    else setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        api_key: apiKey,
        q,
        limit: '24',
        offset: String(offset),
        rating: 'pg-13',
      })
      const res = await fetch(`https://api.giphy.com/v1/gifs/search?${params.toString()}`)
      if (!res.ok) throw new Error(`Giphy error ${res.status}`)
      const data = await res.json()
      if (requestVersion !== requestVersionRef.current) return

      const mapped: GifItem[] = data.data.map((g: any) => ({
        id: g.id,
        title: g.title || 'GIF',
        url: g.images?.downsized_medium?.url || g.images?.fixed_width?.url,
        username: g.username || undefined,
      }))
      setResults((current) => append ? [...current, ...mapped] : mapped)

      const nextOffset = offset + mapped.length
      nextOffsetRef.current = nextOffset
      const totalCount = Number(data.pagination?.total_count) || 0
      setHasMore(mapped.length > 0 && nextOffset < totalCount && nextOffset < 4999)
    } catch (err: unknown) {
      if (requestVersion === requestVersionRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to fetch')
      }
    } finally {
      if (requestVersion === requestVersionRef.current) {
        requestInFlightRef.current = false
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }

  function startSearch(term: string) {
    const clean = term.trim()
    const requestVersion = ++requestVersionRef.current
    requestInFlightRef.current = false
    activeQueryRef.current = clean
    nextOffsetRef.current = 0
    setResults([])
    setHasMore(false)
    setLoadingMore(false)
    setError(null)
    setQuery(clean)

    if (clean) fetchResults(clean, 0, false, requestVersion)
    else setLoading(false)
  }

  function loadMore() {
    const q = activeQueryRef.current
    if (!q || !hasMore || requestInFlightRef.current) return
    fetchResults(q, nextOffsetRef.current, true, requestVersionRef.current)
  }

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (!sentinel || !hasMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore()
      },
      { rootMargin: '400px 0px' }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, results.length])

  function handlePinSearch() {
    const clean = query.trim()
    if (!clean) return

    const nextPinned = Array.from(new Set([clean, ...pinnedSearches])).filter(Boolean)
    setPinnedSearches(nextPinned)
    writePinnedSearches(nextPinned)
    setSelectedPinned(clean)
    setQuery(clean)
    startSearch(clean)
  }

  function handlePinnedClick(term: string) {
    if (selectedPinned === term) {
      setSelectedPinned(null)
      setQuery('')
      return
    }

    setSelectedPinned(term)
    setQuery(term)
    startSearch(term)
  }

  function handleDeletePinned(term: string) {
    const filtered = pinnedSearches.filter((saved) => saved !== term)
    setPinnedSearches(filtered)
    writePinnedSearches(filtered)

    if (selectedPinned === term) {
      setSelectedPinned(null)
      setQuery('')
    }
  }

  return (
    <section className="giphy-search">
      <div className="search-row">
        <label className="search-field" htmlFor="giphy-query">
          <span className="material-icons">search</span>
          <input
            id="giphy-query"
            placeholder="Search"
            value={query}
            onChange={(e) => {
              const nextValue = e.target.value
              setQuery(nextValue)
              if (selectedPinned && nextValue !== selectedPinned) {
                setSelectedPinned(null)
              }
            }}
            onKeyDown={(e) => { if (e.key === 'Enter') startSearch(query) }}
            aria-label="Search Giphy"
          />
        </label>
        <button type="button" className="filled-button" onClick={handlePinSearch}>
          Pin📌
        </button>
        {loading && <div className="loader">Searching…</div>}
      </div>

      {pinnedSearches.length > 0 && (
        <div className="pinned-searches" aria-label="Pinned searches">
          {pinnedSearches.map((term) => (
            <div key={term} className={`pinned-search ${selectedPinned === term ? 'selected' : ''}`}>
              <button
                type="button"
                className="pinned-search-label"
                onClick={() => handlePinnedClick(term)}
                aria-pressed={selectedPinned === term}
              >
                {term}
              </button>

              <button
                type="button"
                className="pinned-search-remove"
                aria-label={`Remove saved search ${term}`}
                title={`Remove ${term}`}
                onClick={() => handleDeletePinned(term)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <div className="error">{error}</div>}

      <div className="giphy-grid" role="list">
        {results.map((g) => (
          <article className="giphy-card" key={g.id} role="listitem">
            <a href={g.url} target="_blank" rel="noopener noreferrer">
              <img src={g.url} alt={g.title} loading="lazy" />
            </a>
          </article>
        ))}
      </div>
      {loadingMore && <p className="loader giphy-loading-more" aria-live="polite">Loading more GIFs…</p>}
      {hasMore && <div ref={loadMoreRef} className="giphy-load-sentinel" aria-hidden="true" />}
    </section>
  )
}
