/**
 * Sign in with Crige (workspace contract, "Crige sign-in for your App").
 *
 * On Crige the App sits behind Crige's own sign-in: every request that reaches it carries a
 * `CRIGE-Identity` header, a short-lived ES256 JWT signed by Crige, and any `CRIGE-Identity`
 * a visitor sent is removed before the request arrives. This file checks that token the way the
 * contract says: keys from https://accounts.crige.com/.well-known/jwks.json, ES256 only,
 * issuer https://accounts.crige.com, `exp`, and the audience exactly `app.<this App's id>`.
 *
 * The App's own id comes from the plain variable CRIGE_APP_ID, which Crige sets on every
 * Marketplace install. Without it no token can be tied to this App, so nothing is accepted.
 */
import { createRemoteJWKSet, jwtVerify } from 'jose'

const ISSUER = 'https://accounts.crige.com'
const keys = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks.json`))

/** Test hook: lets local tests verify against their own keys. Production uses Crige's keys. */
let keySource: Parameters<typeof jwtVerify>[1] = keys
export function setKeySourceForTests(k: Parameters<typeof jwtVerify>[1]) {
  keySource = k
}

export async function crigeIdentity(request: Request, appId: string | undefined): Promise<{ sub: string } | null> {
  const id = (appId ?? '').trim()
  if (!id) return null
  const token = request.headers.get('crige-identity')
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, keySource, {
      issuer: ISSUER,
      audience: `app.${id}`,
      algorithms: ['ES256'],
    })
    if (typeof payload.sub !== 'string' || !payload.sub) return null
    return { sub: payload.sub }
  } catch {
    return null
  }
}
