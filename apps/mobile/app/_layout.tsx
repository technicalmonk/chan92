import React, { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { palette } from "@channel92/ui-tokens";
import { MobileAuthGate } from "@/components/MobileAuthGate";
import { getStoredUser } from "@/lib/auth";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    void getStoredUser()
      .then((u) => setSignedIn(Boolean(u)))
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return null;
  }

  if (!signedIn) {
    return (
      <>
        <StatusBar style="light" />
        <MobileAuthGate onAuthenticated={() => setSignedIn(true)} />
      </>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.bg },
          headerTintColor: palette.text,
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="thread/[id]" options={{ title: "Thread" }} />
      </Stack>
    </>
  );
}
