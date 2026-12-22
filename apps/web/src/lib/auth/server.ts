import { createNeonAuth } from "@neon/auth/next/server";

type NeonAuthServer = ReturnType<typeof createNeonAuth>;

let cachedAuth: NeonAuthServer | null = null;

export function getAuth(): NeonAuthServer {
  if (!cachedAuth) {
    cachedAuth = createNeonAuth({
      baseUrl: process.env.NEON_AUTH_BASE_URL!,
      cookies: {
        secret: process.env.NEON_AUTH_COOKIE_SECRET!,
      },
    });
  }
  return cachedAuth;
}
