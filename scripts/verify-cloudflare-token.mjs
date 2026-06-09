#!/usr/bin/env node
/**
 * Preflight Cloudflare credentials for GitHub Actions deploy.
 * Fails fast with actionable errors before wrangler runs.
 */
const TOKEN = process.env.CLOUDFLARE_API_TOKEN?.trim()
const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID?.trim()

function fail(message) {
  console.error(`::error::${message}`)
  process.exit(1)
}

if (!TOKEN || !ACCOUNT_ID) {
  fail('Missing CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID — see docs/DEPLOY.md')
}

if (/^bearer\s+/i.test(TOKEN)) {
  fail(
    'CLOUDFLARE_API_TOKEN must be the token value only, not "Bearer …". ' +
      'Create an API Token (not Global API Key) in Cloudflare → My Profile → API Tokens.',
  )
}

// Global API Keys are 37 chars; wrangler requires an API Token.
if (/^[a-f0-9]{37}$/i.test(TOKEN)) {
  fail(
    'CLOUDFLARE_API_TOKEN looks like a Global API Key. Wrangler needs an API Token. ' +
      'Dashboard → My Profile → API Tokens → Create Token → Account → Cloudflare Pages → Edit ' +
      '(search "Pages" in the 2026 permission UI; Zone DNS/WAF permissions are not enough).',
  )
}

const headers = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }

async function api(path) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, { headers })
  const body = await res.json()
  if (!body.success) {
    const codes = body.errors?.map((e) => e.code).filter(Boolean).join(', ') || 'unknown'
    const msg = body.errors?.map((e) => e.message).join('; ') || res.statusText
    throw new Error(`${msg} [${codes}]`)
  }
  return body.result
}

try {
  const verify = await api('/user/tokens/verify')
  console.log(`Cloudflare token valid (status: ${verify.status})`)

  const account = await api(`/accounts/${ACCOUNT_ID}`)
  console.log(`Account OK: ${account.name} (${ACCOUNT_ID})`)

  await api(`/accounts/${ACCOUNT_ID}/pages/projects?per_page=1`)
  console.log('Pages API access OK')
} catch (err) {
  const message = err instanceof Error ? err.message : String(err)

  if (/9109|10000|invalid access token|authentication error/i.test(message)) {
    fail(
      'Cloudflare rejected CLOUDFLARE_API_TOKEN. Recreate: My Profile → API Tokens → Create Token → ' +
        'Account resources (your account) + Account permission Cloudflare Pages → Edit. ' +
        'In the 2026 UI, search "Pages"; Zone DNS/WAF/Cache rows are not sufficient. ' +
        'Paste only the token into GitHub secret CLOUDFLARE_API_TOKEN.',
    )
  }

  if (/10000|authentication|permission|not authorized|403|9109/i.test(message)) {
    fail(
      `Cloudflare auth/permission error: ${message}. Needs Account → Cloudflare Pages → Edit ` +
        '(search "Pages") on the account in CLOUDFLARE_ACCOUNT_ID — not Zone-only permissions.',
    )
  }

  if (/7003|account.*not found|invalid account/i.test(message)) {
    fail(
      `CLOUDFLARE_ACCOUNT_ID is wrong for this token: ${message}. Copy Account ID from Dashboard sidebar.`,
    )
  }

  fail(`Cloudflare credential check failed: ${message}`)
}
