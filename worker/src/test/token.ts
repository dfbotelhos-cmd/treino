/* Test helpers: a key pair like Google's and tokens signed with it, plus an in-memory KV. */
import type { CounterStore } from '../limits'

export const PROJECT = 'treino-test'
export const NOW_SEC = 1_800_000_000

const enc = (text: string) => new TextEncoder().encode(text)
export const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export async function makeSigner() {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )
  const publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey)
  const keys = async (kid: string) => (kid === 'k1' ? publicJwk : undefined)

  async function sign(overrides: Record<string, unknown> = {}, kid = 'k1'): Promise<string> {
    const claims = {
      aud: PROJECT,
      iss: `https://securetoken.google.com/${PROJECT}`,
      sub: 'user-1',
      iat: NOW_SEC - 60,
      auth_time: NOW_SEC - 3600,
      exp: NOW_SEC + 3000,
      email_verified: true,
      ...overrides,
    }
    const header = b64url(enc(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' })))
    const payload = b64url(enc(JSON.stringify(claims)))
    const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, enc(`${header}.${payload}`))
    return `${header}.${payload}.${b64url(new Uint8Array(signature))}`
  }
  return { keys, sign }
}

export class MemoryKV implements CounterStore {
  data = new Map<string, string>()
  async get(key: string) {
    return this.data.get(key) ?? null
  }
  async put(key: string, value: string) {
    this.data.set(key, value)
  }
}
