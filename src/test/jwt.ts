/** UTF-8 JSON → base64url, as real JWT issuers encode claims. */
function base64Url(value: object): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Builds an unsigned JWT for tests. `expiresInSec` may be negative for an expired token. */
export function makeTestJwt(
  claims: Partial<{ sub: string; email: string; name: string; role: string }> = {},
  expiresInSec = 3600,
): string {
  const now = Math.floor(Date.now() / 1000)
  const payload = {
    sub: 'user-1',
    email: 'test@test.com',
    name: 'Test User',
    role: 'admin',
    ...claims,
    iat: now,
    exp: now + expiresInSec,
  }
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url(payload)}.signature`
}
