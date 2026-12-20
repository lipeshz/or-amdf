import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator } from "react-native";
import { db } from "./supabase";
import { Btn, Label, message } from "./ui";
import type { Settings, Product, Customer, Quote } from "./models";
type Tables = {
  mdf_materials: Product;
  edge_bands: Product;
  customers: Customer;
  quotes: Quote;
  pricing_settings: Settings;
  workshops: { name: string; id: string };
};
export async function list<K extends keyof Tables>(
  table: K,
  filter?: [string, string],
  limit?: number,
) {
  const rows: Tables[K][] = [];
  for (;;) {
    let query = db
      .from(table)
      .select("*")
      .order("created_at", { ascending: false })
      .order("id");
    if (filter) query = query.eq(...filter);
    const { data, error } = await query.range(
      rows.length,
      rows.length + (limit ?? 250) - 1,
    );
    if (error) throw error;
    rows.push(...(data as unknown as Tables[K][]));
    if (data.length < 250 || limit) return rows;
  }
}
export async function single<K extends keyof Tables>(table: K, id?: string) {
  const [row] = await list(table, id ? ["id", id] : undefined, 1);
  if (!row)
    throw Error(
      "Registro não encontrado. Confira seu vínculo com a marcenaria.",
    );
  return row;
}
export async function change(
  table: keyof Tables,
  id: string,
  values: object,
  create = false,
) {
  const q = db.from(table);
  const { error } = await (
    create ? q.insert({ ...values, id }) : q.update(values).eq("id", id)
  )
    .select("id")
    .single();
  if (error) throw error;
}
export async function remove(id: string) {
  const { error } = await db
    .from("mdf_materials")
    .delete()
    .eq("id", id)
    .select("id")
    .single();
  if (error) throw error;
}
export function useData<T>(loader: (revision: number) => Promise<T>) {
  const [data, set] = useState<T>(),
    [error, E] = useState(""),
    [revision, R] = useState(0);
  const refresh = () => R((n) => n + 1);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      E("");
      loader(revision)
        .then((x) => {
          if (live) set(x);
        })
        .catch((e) => {
          if (live) E(message(e));
        });
      return () => {
        live = false;
      };
    }, [loader, revision]),
  );
  const feedback = error ? (
    <>
      <Label>{error}</Label>
      <Btn label="Tentar novamente" on={refresh} />
    </>
  ) : data === undefined ? (
    <ActivityIndicator />
  ) : null;
  return { data, feedback, refresh };
}
