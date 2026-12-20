import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, AppState } from "react-native";
import { configured, db } from "../src/supabase";
import { Label, Page } from "../src/ui";
export default function Layout() {
  const [uid, set] = useState<string | null>();
  useEffect(() => {
    if (!configured) return;
    const { data } = db.auth.onAuthStateChange((_, s) =>
      set(s?.user.id ?? null),
    );
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") db.auth.startAutoRefresh();
      else db.auth.stopAutoRefresh();
    });
    return () => {
      data.subscription.unsubscribe();
      sub.remove();
    };
  }, []);
  if (!configured)
    return (
      <Page title="Orça MDF">
        <Label>
          Configure a URL e a chave publicável do Supabase no .env e reinicie o
          Expo.
        </Label>
      </Page>
    );
  if (uid === undefined) return <ActivityIndicator />;
  return (
    <>
      <StatusBar style="auto" />
      <Stack key={uid ?? "guest"} screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!uid}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={!!uid}>
          <Stack.Screen name="(private)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
