import React from "react";
import { Tabs } from "expo-router";
import { palette } from "@channel92/ui-tokens";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: palette.bg },
        headerTintColor: palette.text,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
        },
        tabBarActiveTintColor: palette.accentStrong,
        tabBarInactiveTintColor: palette.textSubtle,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Watch" }} />
      <Tabs.Screen name="channels" options={{ title: "Channels" }} />
      <Tabs.Screen name="library" options={{ title: "Library" }} />
      <Tabs.Screen name="saved" options={{ title: "Saved" }} />
    </Tabs>
  );
}
