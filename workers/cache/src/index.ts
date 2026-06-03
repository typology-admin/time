/**
 * Placeholder: KV-backed edge cache for viewport + LOD query keys.
 * Deploy after Workers route is bound to time.typology.network.
 */
export default {
  async fetch(): Promise<Response> {
    return new Response('time.typology.network edge cache — not wired', { status: 501 })
  },
}
