import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import * as secure from "expo-secure-store";
import { randomUUID } from "expo-crypto";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = !!url && !!key;

// Publish the new manifest only after every SecureStore chunk was written.
async function parts(k: string) {
  const meta = await secure.getItemAsync(k);
  if (!meta) return [];
  const [version, count] = meta.split(":");
  return Array.from(
    { length: Number(count) },
    (_, i) => k + "." + version + "." + i,
  );
}
async function clear(keys: string[]) {
  await Promise.all(keys.map((k) => secure.deleteItemAsync(k)));
}
const storage = {
  async getItem(k: string) {
    const keys = await parts(k);
    if (!keys.length) return null;
    const values = await Promise.all(keys.map((x) => secure.getItemAsync(x)));
    return values.includes(null) ? null : decodeURIComponent(values.join(""));
  },
  async setItem(k: string, v: string) {
    const old = await parts(k),
      version = randomUUID();
    const chunks = encodeURIComponent(v).match(/.{1,1600}/g) ?? [];
    await Promise.all(
      chunks.map((s, i) => secure.setItemAsync(k + "." + version + "." + i, s)),
    );
    await secure.setItemAsync(k, version + ":" + chunks.length);
    await clear(old);
  },
  async removeItem(k: string) {
    const old = await parts(k);
    await secure.deleteItemAsync(k);
    await clear(old);
  },
};
export const db = createClient(
  url || "https://unconfigured.invalid",
  key || "missing",
  {
    auth: {
      storage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
);
