import { useEffect, useState } from 'react'
import { fetchWikidataImageUrl } from '../../data/fetchWikidataMedia'

const cache = new Map<string, string | null>()

export function useSegmentThumbnail(wikidataId: string | null): string | null {
  const [url, setUrl] = useState<string | null>(() =>
    wikidataId ? (cache.get(wikidataId) ?? null) : null,
  )

  useEffect(() => {
    if (!wikidataId || !/^Q\d/i.test(wikidataId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset on prop change
      setUrl(null)
      return
    }
    if (cache.has(wikidataId)) {
      setUrl(cache.get(wikidataId) ?? null)
      return
    }

    let cancelled = false
    void fetchWikidataImageUrl(wikidataId).then((imageUrl) => {
      cache.set(wikidataId, imageUrl)
      if (!cancelled) setUrl(imageUrl)
    })

    return () => {
      cancelled = true
    }
  }, [wikidataId])

  return url
}
