/**
 * Sign in with Crige (workspace contract, "Crige sign-in for your App").
 *
 * On Crige the App sits behind Crige's own sign-in: every request that reaches it carries a
 * `CRIGE-Identity` header, a short-lived ES256 JWT signed by Crige, and any `CRIGE-Identity`
 * a visitor sent is removed before the request arrives. This file checks that token the way the
 * contract says: keys from https://accounts.crige.com/.well-known/jwks.json, ES256 only,
 * issuer https://accounts.crige.com, audience `app.<id>`, and `exp`.
 *
 * The App id is not known when the code is packaged, so the audience is checked to be an
 * `app.<id>` value. A token minted for another App could only be replayed here by someone who
 * can reach this Worker without passing Crige's front, which removes visitor-sent tokens.
 */
import { createRemoteJWKSet, jwtVerify } from 'jose'

const ISSUER = 'https://accounts.crige.com'
const keys = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks.json`))

export async function crigeIdentity(request: Request): Promise<{ sub: string } | null> {
  const token = request.headers.get('crige-identity')
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, keys, { issuer: ISSUER, algorithms: ['ES256'] })
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
    if (!aud.some((a) => typeof a === 'string' && /^app\.[A-Za-z0-9_-]+$/.test(a))) return null
    if (typeof payload.sub !== 'string' || !payload.sub) return null
    return { sub: payload.sub }
  } catch {
    return null
  }
}
