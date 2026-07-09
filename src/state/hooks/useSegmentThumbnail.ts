import { useEffect, useState } from 'react'
import { fetchWikidataImageUrl } from '../../data/fetchWikidataMedia'

const cache = new Map<string, string | null>()

function cacheKey(wikidataId: string, expectedTitle?: string | null): string {
  return expectedTitle?.trim() ? `${wikidataId}::${expectedTitle.trim().toLowerCase()}` : wikidataId
}

export function useSegmentThumbnail(
  wikidataId: string | null,
  expectedTitle?: string | null,
): string | null {
  const key = wikidataId ? cacheKey(wikidataId, expectedTitle) : null
  const [url, setUrl] = useState<string | null>(() => (key ? (cache.get(key) ?? null) : null))

  useEffect(() => {
    if (!wikidataId || !/^Q\d/i.test(wikidataId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset on prop change
      setUrl(null)
      return
    }
    const lookupKey = cacheKey(wikidataId, expectedTitle)
    if (cache.has(lookupKey)) {
      setUrl(cache.get(lookupKey) ?? null)
      return
    }

    setUrl(null)
    let cancelled = false
    void fetchWikidataImageUrl(wikidataId, 96, {
      expectedTitle: expectedTitle ?? undefined,
    }).then((imageUrl) => {
      cache.set(lookupKey, imageUrl)
      if (!cancelled) setUrl(imageUrl)
    })

    return () => {
      cancelled = true
    }
  }, [wikidataId, expectedTitle])

  return url
}
