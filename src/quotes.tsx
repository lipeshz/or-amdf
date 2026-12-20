import { db } from "./supabase";
import { single, list } from "./data";
import type { Client } from "./customers";
import { format, money, type Quote } from "./models";
import { Box, Label, Title } from "./ui";
import type { Line, calculate } from "./domain/pricing";
export async function options() {
  const [settings, clients, materials, bands] = await Promise.all([
    single("pricing_settings"),
    list("customers"),
    list("mdf_materials"),
    list("edge_bands"),
  ]);
  return {
    settings,
    clients,
    materials: materials.filter((p) => p.active),
    bands: bands.filter((p) => p.active),
  };
}
export async function issue(
  request: string,
  client: Client,
  q: ReturnType<typeof calculate>,
) {
  const pieces = q.lines.map(
    ({
      length,
      width,
      qty,
      cuts,
      origin,
      material,
      band,
      sides,
      supplied,
    }) => ({
      length,
      width,
      qty,
      cuts,
      origin,
      material: material.id,
      band: band?.id,
      sides,
      supplied,
    }),
  );
  const { data, error } = await db.rpc("issue", {
    request_id_in: request,
    client: client.id
      ? { id: client.id }
      : { name: client.name, phone: client.phone },
    pieces,
    discount_in: q.discount,
    expected: q.total,
  });
  if (error) throw error;
  return data as string;
}
export async function details(id: string) {
  const quote = await single("quotes", id);
  const lines: Line[] = [];
  for (;;) {
    const { data, error } = await db
      .from("quote_items")
      .select("snapshot,unit,amount")
      .eq("quote_id", id)
      .order("position")
      .range(lines.length, lines.length + 249);
    if (error) throw error;
    lines.push(
      ...data.map((x) => ({ ...x.snapshot, unit: x.unit, amount: x.amount })),
    );
    if (data.length < 250) break;
  }
  return { quote, lines };
}
export function Summary({
  q,
}: {
  q: Pick<Quote, "subtotal" | "discount" | "reduction" | "total" | "settings">;
}) {
  const s = q.settings;
  return (
    <Box>
      <Label>
        Corte {money(s.cut)} · Sobra {format(s.scrap)}% · Chapa{" "}
        {format(s.sheet)}%
      </Label>
      <Label>Subtotal · {money(q.subtotal)}</Label>
      <Label>
        Desconto de {format(q.discount)}% · − {money(q.reduction)}
      </Label>
      <Title>Total · {money(q.total)}</Title>
    </Box>
  );
}
