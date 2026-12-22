import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { createApiClient } from "@channel92/api-client";

const TOKEN_KEY = "channel92_auth_jwt";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  "http://localhost:3000";

export async function getStoredToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string | null): Promise<void> {
  if (!token) {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export const mobileApi = createApiClient({
  baseUrl: API_BASE_URL,
  getToken: getStoredToken,
});
