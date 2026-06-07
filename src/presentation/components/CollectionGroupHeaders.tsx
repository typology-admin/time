import type { CollectionGroupHeader } from './collectionGroupLayout'

export function CollectionGroupHeaders({ headers }: { headers: CollectionGroupHeader[] }) {
  if (!headers.length) return null

  return (
    <>
      {headers.map((h) => (
        <div
          key={h.key}
          className="collection-group-header"
          style={{
            top: h.top,
            left: h.left,
            width: h.width,
          }}
        >
          <span className="collection-group-header-label">{h.label}</span>
          {h.sublabel ? (
            <span className="collection-group-header-sublabel">{h.sublabel}</span>
          ) : null}
          <span className="collection-group-header-count">{h.memberCount}</span>
        </div>
      ))}
    </>
  )
}
