import { useEffect, useState } from 'react'
import { fetchWikidataImageUrl, loadImageForCanvas } from '../../data/fetchWikidataMedia'

const cache = new Map<string, string | null>()

function cacheKey(wikidataId: string, expectedTitle?: string | null, width = 96): string {
  const titlePart = expectedTitle?.trim() ? expectedTitle.trim().toLowerCase() : ''
  return `${wikidataId}::${width}::${titlePart}`
}

export function useSegmentThumbnail(
  wikidataId: string | null,
  expectedTitle?: string | null,
  width = 96,
): string | null {
  const key = wikidataId ? cacheKey(wikidataId, expectedTitle, width) : null
  const [url, setUrl] = useState<string | null>(() => (key ? (cache.get(key) ?? null) : null))

  useEffect(() => {
    if (!wikidataId || !/^Q\d/i.test(wikidataId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset on prop change
      setUrl(null)
      return
    }
    const lookupKey = cacheKey(wikidataId, expectedTitle, width)
    if (cache.has(lookupKey)) {
      setUrl(cache.get(lookupKey) ?? null)
      return
    }

    setUrl(null)
    let cancelled = false
    void fetchWikidataImageUrl(wikidataId, width, {
      expectedTitle: expectedTitle ?? undefined,
    }).then((imageUrl) => {
      cache.set(lookupKey, imageUrl)
      if (!cancelled) setUrl(imageUrl)
    })

    return () => {
      cancelled = true
    }
  }, [wikidataId, expectedTitle, width])

  return url
}

/** Resolved image element for canvas painting (shares URL cache with useSegmentThumbnail). */
export function useSegmentThumbnailImage(
  wikidataId: string | null,
  expectedTitle?: string | null,
  width = 96,
): HTMLImageElement | null {
  const url = useSegmentThumbnail(wikidataId, expectedTitle, width)
  const [image, setImage] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!url) {
      setImage(null)
      return
    }
    let cancelled = false
    void loadImageForCanvas(url, width).then((loaded) => {
      if (!cancelled) setImage(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [url, width])

  return image
}
