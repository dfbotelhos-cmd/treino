/*
 * Firebase login check, with no extra library: the app sends the account's ID token (a JWT signed by
 * Google), and the Worker checks the signature with Google's public keys and the claims Firebase documents.
 */

export interface VerifiedUser {
  uid: string
  /** Google logins always are; e-mail logins only after the confirmation link. */
  emailVerified: boolean
}

/** Finds Google's public key (JWK) by its id. */
export type KeyLookup = (kid: string) => Promise<JsonWebKey | undefined>

export class AuthError extends Error {}

interface Claims {
  aud?: unknown
  iss?: unknown
  sub?: unknown
  exp?: unknown
  iat?: unknown
  auth_time?: unknown
  email_verified?: unknown
}

/** Clocks are never perfectly in sync: a token "from the future" by up to 5 min is fine. */
const CLOCK_SKEW_SEC = 300

export function base64UrlToBytes(text: string): Uint8Array<ArrayBuffer> {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4)
  const binary = atob(padded)
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

function decodeJson(part: string): unknown {
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(part)))
}

export async function verifyFirebaseToken(
  token: string,
  projectId: string,
  keys: KeyLookup,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<VerifiedUser> {
  const parts = token.split('.')
  if (parts.length !== 3) throw new AuthError('malformed token')
  const [headerPart, payloadPart, signaturePart] = parts as [string, string, string]

  let header: { alg?: unknown; kid?: unknown }
  let claims: Claims
  try {
    header = decodeJson(headerPart) as typeof header
    claims = decodeJson(payloadPart) as Claims
  } catch {
    throw new AuthError('malformed token')
  }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new AuthError('unexpected algorithm')

  const jwk = await keys(header.kid)
  if (!jwk) throw new AuthError('unknown key')
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  const signed = new TextEncoder().encode(`${headerPart}.${payloadPart}`)
  let valid: boolean
  try {
    valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, base64UrlToBytes(signaturePart), signed)
  } catch {
    valid = false
  }
  if (!valid) throw new AuthError('bad signature')

  if (claims.aud !== projectId) throw new AuthError('wrong project')
  if (claims.iss !== `https://securetoken.google.com/${projectId}`) throw new AuthError('wrong issuer')
  if (typeof claims.exp !== 'number' || claims.exp <= nowSec) throw new AuthError('expired')
  if (typeof claims.iat !== 'number' || claims.iat > nowSec + CLOCK_SKEW_SEC) throw new AuthError('issued in the future')
  if (typeof claims.auth_time === 'number' && claims.auth_time > nowSec + CLOCK_SKEW_SEC) {
    throw new AuthError('login in the future')
  }
  if (typeof claims.sub !== 'string' || claims.sub === '' || claims.sub.length > 128) throw new AuthError('no user')
  return { uid: claims.sub, emailVerified: claims.email_verified === true }
}

const GOOGLE_KEYS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
/** An unknown key id may mean Google rotated its keys: fetch again, but at most once a minute. */
const MIN_REFETCH_MS = 60_000

/** Google's keys, kept as long as Google's Cache-Control allows. */
export function googleKeys(fetchFn: typeof fetch = fetch, now: () => number = Date.now): KeyLookup {
  let cache: { keys: Map<string, JsonWebKey>; fetchedAt: number; until: number } | null = null
  return async (kid) => {
    const t = now()
    const stale = !cache || cache.until < t
    const missing = cache !== null && !cache.keys.has(kid) && t - cache.fetchedAt > MIN_REFETCH_MS
    if (stale || missing) {
      const res = await fetchFn(GOOGLE_KEYS_URL)
      if (!res.ok) throw new Error(`Google keys: HTTP ${res.status}`)
      const body = (await res.json()) as { keys?: (JsonWebKey & { kid?: string })[] }
      const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1] ?? 3600)
      const keys = new Map<string, JsonWebKey>()
      for (const k of body.keys ?? []) if (k.kid) keys.set(k.kid, k)
      cache = { keys, fetchedAt: t, until: t + maxAge * 1000 }
    }
    return cache?.keys.get(kid)
  }
}
