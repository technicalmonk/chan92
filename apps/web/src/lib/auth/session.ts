import { createRemoteJWKSet, jwtVerify } from "jose";
import { getAuth } from "./server";

export interface AuthenticatedUser {
  id: string;
  email?: string | null;
  name?: string | null;
}

let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
  if (!jwksUrl) return null;
  if (!cachedJwks) {
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
  }
  return cachedJwks;
}

/**
 * Authenticates both:
 * 1) Mobile clients (iOS/Android) sending `Authorization: Bearer <Neon Auth EdDSA JWT>`
 * 2) Web clients authenticated via Neon Auth Next.js session cookies
 */
export async function getAuthenticatedUser(
  request: Request
): Promise<AuthenticatedUser | null> {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length).trim();
    const jwks = getJwks();
    if (token && jwks) {
      try {
        const { payload } = await jwtVerify(token, jwks);
        if (typeof payload.sub === "string" && payload.sub.length > 0) {
          return {
            id: payload.sub,
            email: typeof payload.email === "string" ? payload.email : null,
            name: typeof payload.name === "string" ? payload.name : null,
          };
        }
      } catch {
        return null;
      }
    }
    return null;
  }

  const { data: session } = await getAuth().getSession();
  if (!session?.user?.id) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email ?? null,
    name: session.user.name ?? null,
  };
}
