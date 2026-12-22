import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { getStoredToken, setStoredToken } from "@/lib/api";

const USER_STORAGE_KEY = "channel92_auth_user";
const SESSION_TOKEN_KEY = "channel92_auth_session_token";

export interface MobileAuthUser {
  id?: string;
  email: string;
  name: string | null;
}

export interface MobileAuthResult {
  user: MobileAuthUser;
  token: string;
}

interface BetterAuthUserPayload {
  id?: unknown;
  email?: unknown;
  name?: unknown;
}

interface BetterAuthResponsePayload {
  token?: unknown;
  jwt?: unknown;
  user?: BetterAuthUserPayload;
  session?: { token?: unknown } | null;
  message?: unknown;
  code?: unknown;
  error?: unknown;
}

function getRawNeonAuthUrl(): string | null {
  const fromEnv = process.env.EXPO_PUBLIC_NEON_AUTH_URL;
  const fromExtra = Constants.expoConfig?.extra?.neonAuthUrl;
  const candidate =
    typeof fromEnv === "string" && fromEnv.trim().length > 0
      ? fromEnv
      : typeof fromExtra === "string" && fromExtra.trim().length > 0
        ? fromExtra
        : null;

  return candidate ? candidate.trim().replace(/\/+$/, "") : null;
}

function requireNeonAuthUrl(): string {
  const url = getRawNeonAuthUrl();
  if (!url) {
    throw new Error(
      "Neon Auth is not configured. Set EXPO_PUBLIC_NEON_AUTH_URL in your Expo environment and restart the app."
    );
  }
  return url;
}

function isJwtToken(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parts = value.trim().split(".");
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

async function parseJsonSafe(res: Response): Promise<BetterAuthResponsePayload | null> {
  const text = await res.text().catch(() => "");
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object") {
      return parsed as BetterAuthResponsePayload;
    }
    return null;
  } catch {
    return null;
  }
}

function extractErrorMessage(
  res: Response,
  payload: BetterAuthResponsePayload | null,
  fallback: string
): string {
  if (payload) {
    if (typeof payload.message === "string" && payload.message.trim().length > 0) {
      return payload.message.trim();
    }
    if (typeof payload.error === "string" && payload.error.trim().length > 0) {
      return payload.error.trim();
    }
    if (
      payload.error &&
      typeof payload.error === "object" &&
      "message" in payload.error &&
      typeof (payload.error as { message?: unknown }).message === "string"
    ) {
      const nested = (payload.error as { message: string }).message.trim();
      if (nested.length > 0) return nested;
    }
  }
  if (res.status === 401) {
    return "Invalid email or password.";
  }
  if (res.status === 409 || res.status === 422) {
    return "An account with this email already exists or the input is invalid.";
  }
  return `${fallback} (HTTP ${res.status})`;
}

function normalizeUser(
  rawUser: BetterAuthUserPayload | undefined,
  fallbackEmail: string,
  fallbackName: string | null = null
): MobileAuthUser {
  const email =
    typeof rawUser?.email === "string" && rawUser.email.trim().length > 0
      ? rawUser.email.trim()
      : fallbackEmail;
  const name =
    typeof rawUser?.name === "string" && rawUser.name.trim().length > 0
      ? rawUser.name.trim()
      : fallbackName;
  const id =
    typeof rawUser?.id === "string" && rawUser.id.trim().length > 0
      ? rawUser.id.trim()
      : undefined;

  return { id, email, name };
}

function buildAuthHeaders(sessionToken: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }
  return headers;
}

async function fetchJwtFromTokenEndpoint(
  authBase: string,
  sessionToken: string | null
): Promise<string | null> {
  const res = await fetch(`${authBase}/token`, {
    method: "GET",
    headers: buildAuthHeaders(sessionToken),
    credentials: "include",
  });

  const headerJwt = res.headers.get("set-auth-jwt");
  if (isJwtToken(headerJwt)) {
    return headerJwt.trim();
  }

  if (!res.ok) {
    return null;
  }

  const data = await parseJsonSafe(res);
  if (isJwtToken(data?.token)) {
    return data.token.trim();
  }
  if (isJwtToken(data?.jwt)) {
    return data.jwt.trim();
  }
  return null;
}

async function fetchGetSession(
  authBase: string,
  sessionToken: string | null
): Promise<{ user: BetterAuthUserPayload | undefined; jwt: string | null }> {
  const res = await fetch(`${authBase}/get-session`, {
    method: "GET",
    headers: buildAuthHeaders(sessionToken),
    credentials: "include",
  });

  const headerJwt = res.headers.get("set-auth-jwt");
  const jwt = isJwtToken(headerJwt) ? headerJwt.trim() : null;

  if (!res.ok) {
    return { user: undefined, jwt };
  }

  const data = await parseJsonSafe(res);
  return { user: data?.user, jwt };
}

async function resolveEdDsaJwtAndUser(
  authBase: string,
  res: Response,
  payload: BetterAuthResponsePayload | null,
  fallbackEmail: string,
  fallbackName: string | null
): Promise<{ jwt: string; user: MobileAuthUser; sessionToken: string | null }> {
  const headerJwt = res.headers.get("set-auth-jwt");
  const headerSessionToken = res.headers.get("set-auth-token");

  const bodyToken = typeof payload?.token === "string" ? payload.token.trim() : null;
  const nestedSessionToken =
    typeof payload?.session?.token === "string" ? payload.session.token.trim() : null;

  const sessionToken =
    (headerSessionToken && headerSessionToken.trim().length > 0
      ? headerSessionToken.trim()
      : null) ??
    nestedSessionToken ??
    (bodyToken && !isJwtToken(bodyToken) ? bodyToken : null);

  let jwt: string | null = isJwtToken(headerJwt)
    ? headerJwt.trim()
    : isJwtToken(bodyToken)
      ? bodyToken
      : isJwtToken(payload?.jwt)
        ? payload.jwt.trim()
        : null;

  let rawUser: BetterAuthUserPayload | undefined = payload?.user;

  if (!jwt) {
    jwt = await fetchJwtFromTokenEndpoint(authBase, sessionToken);
  }

  if (!jwt || !rawUser) {
    const sessionResult = await fetchGetSession(authBase, sessionToken);
    if (!jwt && sessionResult.jwt) {
      jwt = sessionResult.jwt;
    }
    if (!rawUser && sessionResult.user) {
      rawUser = sessionResult.user;
    }
  }

  if (!jwt) {
    throw new Error(
      "Signed in, but Neon Auth did not issue a session JWT. Verify JWT support is enabled on your Neon Auth endpoint."
    );
  }

  const user = normalizeUser(rawUser, fallbackEmail, fallbackName);
  return { jwt, user, sessionToken };
}

async function storeSessionData(
  jwt: string,
  user: MobileAuthUser,
  sessionToken: string | null
): Promise<void> {
  await setStoredToken(jwt);
  await SecureStore.setItemAsync(
    USER_STORAGE_KEY,
    JSON.stringify({
      id: user.id,
      email: user.email,
      name: user.name,
    })
  );
  if (sessionToken) {
    await SecureStore.setItemAsync(SESSION_TOKEN_KEY, sessionToken);
  }
}

export async function getStoredUser(): Promise<MobileAuthUser | null> {
  try {
    const raw = await SecureStore.getItemAsync(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.email !== "string" || record.email.trim().length === 0) {
      return null;
    }
    return {
      id: typeof record.id === "string" ? record.id : undefined,
      email: record.email,
      name: typeof record.name === "string" ? record.name : null,
    };
  } catch {
    return null;
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<MobileAuthResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error("Please enter your email address.");
  }
  if (!password) {
    throw new Error("Please enter your password.");
  }

  const authBase = requireNeonAuthUrl();
  let res: Response;
  try {
    res = await fetch(`${authBase}/sign-in/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        email: normalizedEmail,
        password,
      }),
    });
  } catch {
    throw new Error(
      "Unable to reach Neon Auth. Check your network connection and EXPO_PUBLIC_NEON_AUTH_URL."
    );
  }

  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractErrorMessage(res, payload, "Sign in failed"));
  }

  const { jwt, user, sessionToken } = await resolveEdDsaJwtAndUser(
    authBase,
    res,
    payload,
    normalizedEmail,
    null
  );

  await storeSessionData(jwt, user, sessionToken);
  return { user, token: jwt };
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string
): Promise<MobileAuthResult> {
  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (!trimmedName) {
    throw new Error("Please enter your name.");
  }
  if (!normalizedEmail) {
    throw new Error("Please enter your email address.");
  }
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }

  const authBase = requireNeonAuthUrl();
  let res: Response;
  try {
    res = await fetch(`${authBase}/sign-up/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        name: trimmedName,
        email: normalizedEmail,
        password,
      }),
    });
  } catch {
    throw new Error(
      "Unable to reach Neon Auth. Check your network connection and EXPO_PUBLIC_NEON_AUTH_URL."
    );
  }

  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractErrorMessage(res, payload, "Account creation failed"));
  }

  const { jwt, user, sessionToken } = await resolveEdDsaJwtAndUser(
    authBase,
    res,
    payload,
    normalizedEmail,
    trimmedName
  );

  await storeSessionData(jwt, user, sessionToken);
  return { user, token: jwt };
}

export async function signOutMobile(): Promise<void> {
  const authBase = getRawNeonAuthUrl();
  let sessionToken: string | null = null;
  let jwtToken: string | null = null;

  try {
    sessionToken = await SecureStore.getItemAsync(SESSION_TOKEN_KEY);
  } catch {
    sessionToken = null;
  }

  try {
    jwtToken = await getStoredToken();
  } catch {
    jwtToken = null;
  }

  if (authBase) {
    try {
      const bearer = sessionToken ?? jwtToken;
      await fetch(`${authBase}/sign-out`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify({}),
      });
    } catch {
      // Ignore network failures during sign-out and always clear local credentials.
    }
  }

  await Promise.allSettled([
    setStoredToken(null),
    SecureStore.deleteItemAsync(USER_STORAGE_KEY),
    SecureStore.deleteItemAsync(SESSION_TOKEN_KEY),
  ]);
}
