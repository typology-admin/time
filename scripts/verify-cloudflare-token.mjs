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

// Token IDs are UUIDs; the secret value is only shown once at creation.
if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(TOKEN)) {
  fail(
    'CLOUDFLARE_API_TOKEN looks like a Token ID (UUID), not the secret value. ' +
      'Cloudflare shows the secret only once when you create the token — recreate the token and paste that value.',
  )
}

if (TOKEN.length < 20) {
  fail(
    `CLOUDFLARE_API_TOKEN is too short (${TOKEN.length} chars). Paste the full secret from token creation, not a partial copy.`,
  )
}

const headers = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }
const isAccountToken = TOKEN.startsWith('cfat_')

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

async function verifyToken() {
  if (isAccountToken) {
    const verify = await api(`/accounts/${ACCOUNT_ID}/tokens/verify`)
    console.log(`Cloudflare account token valid (status: ${verify.status})`)
    return verify
  }

  try {
    const verify = await api('/user/tokens/verify')
    console.log(`Cloudflare user token valid (status: ${verify.status})`)
    return verify
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    if (/invalid api token|\[1000\]/i.test(message)) {
      // Legacy tokens without cfut_/cfat_ prefix — try account verify as fallback.
      const verify = await api(`/accounts/${ACCOUNT_ID}/tokens/verify`)
      console.log(`Cloudflare account token valid (status: ${verify.status})`)
      return verify
    }
    throw err
  }
}

try {
  await verifyToken()

  let accountName = ACCOUNT_ID
  try {
    const account = await api(`/accounts/${ACCOUNT_ID}`)
    accountName = account.name
    console.log(`Account OK: ${account.name} (${ACCOUNT_ID})`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    if (isAccountToken && /9109|10000|authentication|not authorized|403|permission/i.test(message)) {
      console.log('Account metadata skipped (account token has Pages-only scope)')
    } else if (/7003|account.*not found|invalid account/i.test(message)) {
      fail(
        `CLOUDFLARE_ACCOUNT_ID does not match this token: ${message}. ` +
          'Copy Account ID from Dashboard sidebar (account that owns time-5t3).',
      )
    } else if (/9109|10000|authentication|not authorized|403|permission/i.test(message)) {
      fail(
        `Token is valid but cannot read account ${ACCOUNT_ID}: ${message}. ` +
          'Recreate the token with Account resources including this account and ' +
          'Account → Account Settings → Read (optional) + Cloudflare Pages → Edit.',
      )
    } else if (!isAccountToken) {
      fail(`Account check failed: ${message}`)
    } else {
      console.log('Account metadata skipped (account token has Pages-only scope)')
    }
  }

  try {
    await api(`/accounts/${ACCOUNT_ID}/pages/projects?per_page=1`)
    console.log('Pages API access OK')
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    if (/9109|10000|authentication|not authorized|403|permission/i.test(message)) {
      fail(
        `Token is valid for account "${accountName}" but lacks Pages deploy permission: ${message}. ` +
          'Edit or recreate the token: Account resources (this account) → ' +
          'Account permission **Cloudflare Pages → Edit** (search "Pages" in the 2026 UI). ' +
          'Zone DNS/WAF/Workers-only tokens are not enough for wrangler pages deploy.',
      )
    }
    fail(`Pages API check failed: ${message}`)
  }
} catch (err) {
  const message = err instanceof Error ? err.message : String(err)

  if (/invalid api token|\[1000\]/i.test(message)) {
    fail(
      'Cloudflare error [1000] Invalid API Token. Common causes: ' +
        '(1) wrong secret pasted, (2) token revoked, (3) Account API Token (cfat_…) checked via user verify — script now handles this; pull latest. ' +
        'User tokens: My Profile → API Tokens. Account tokens: Manage Account → Account API tokens. ' +
        'Both work if they include Account → Pages Write. ' +
        'Or run: CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… ./scripts/setup-cloudflare-github-secrets.sh',
    )
  }

  if (/9109|10000|invalid access token|authentication error/i.test(message)) {
    fail(
      'Cloudflare rejected CLOUDFLARE_API_TOKEN on verify. Recreate: My Profile → API Tokens → Create Token → ' +
        'Account resources (your account) + Account permission Cloudflare Pages → Edit. ' +
        'In the 2026 UI, search "Pages"; Zone DNS/WAF/Cache rows are not sufficient. ' +
        'Paste only the token into GitHub secret CLOUDFLARE_API_TOKEN.',
    )
  }

  fail(`Cloudflare credential check failed: ${message}`)
}
