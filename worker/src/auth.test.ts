// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { AuthError, googleKeys, verifyFirebaseToken } from './auth'
import { b64url, makeSigner, NOW_SEC, PROJECT } from './test/token'

describe('verifyFirebaseToken', async () => {
  const { keys, sign } = await makeSigner()
  const verify = (token: string) => verifyFirebaseToken(token, PROJECT, keys, NOW_SEC)

  it('accepts a valid token and reads the account', async () => {
    await expect(verify(await sign())).resolves.toEqual({ uid: 'user-1', emailVerified: true })
    await expect(verify(await sign({ email_verified: false }))).resolves.toEqual({ uid: 'user-1', emailVerified: false })
  })

  it.each([
    ['expired', { exp: NOW_SEC - 1 }],
    ['another project', { aud: 'outro-projeto' }],
    ['another issuer', { iss: 'https://securetoken.google.com/outro' }],
    ['no account', { sub: '' }],
    ['issued in the future', { iat: NOW_SEC + 3600 }],
  ])('refuses a token %s', async (_name, claims) => {
    await expect(verify(await sign(claims))).rejects.toBeInstanceOf(AuthError)
  })

  it('refuses a changed token, an unknown key and garbage', async () => {
    const [h, , s] = (await sign()).split('.')
    const forged = b64url(new TextEncoder().encode(JSON.stringify({ aud: PROJECT, sub: 'outra-pessoa' })))
    await expect(verify(`${h}.${forged}.${s}`)).rejects.toBeInstanceOf(AuthError)
    await expect(verify(await sign({}, 'k2'))).rejects.toBeInstanceOf(AuthError)
    await expect(verify('nada')).rejects.toBeInstanceOf(AuthError)
    await expect(verify('a.b.c')).rejects.toBeInstanceOf(AuthError)
  })
})

describe('googleKeys', () => {
  const response = (kids: string[]) =>
    new Response(JSON.stringify({ keys: kids.map((kid) => ({ kid, kty: 'RSA', n: 'x', e: 'AQAB' })) }), {
      headers: { 'cache-control': 'public, max-age=600' },
    })

  it('keeps the keys for the time Google allows, and refetches at most once a minute for an unknown id', async () => {
    let t = 0
    const fetchFn = vi.fn(async () => response(['a']))
    const lookup = googleKeys(fetchFn as unknown as typeof fetch, () => t)
    expect(((await lookup('a')) as { kid?: string } | undefined)?.kid).toBe('a')
    expect(await lookup('b')).toBeUndefined()
    expect(fetchFn).toHaveBeenCalledTimes(1)
    t = 61_000
    await lookup('b')
    expect(fetchFn).toHaveBeenCalledTimes(2)
    t = 601_000 + 61_000
    await lookup('a')
    expect(fetchFn).toHaveBeenCalledTimes(3)
  })
})
