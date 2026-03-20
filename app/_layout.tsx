import { ThemeProvider } from "@/hooks/useTheme";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { Stack } from "expo-router";
import { useState } from "react";
import LoadingScreen from "@/components/LoadingScreen";

const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!, {
  unsavedChangesWarning: false,
});

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  if (!ready) {
    return (
      <ConvexProvider client={convex}>
        <ThemeProvider>
          <LoadingScreen onFinish={() => setReady(true)} />
        </ThemeProvider>
      </ConvexProvider>
    );
  }

  return (
    <ConvexProvider client={convex}>
      <ThemeProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </ThemeProvider>
    </ConvexProvider>
  );
}