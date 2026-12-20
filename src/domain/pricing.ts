import type { Product, Settings } from "../models";
export const origins = {
  client: "Cliente",
  scrap: "Sobra",
  sheet: "Chapa inteira",
};
export type Piece = {
  material: Product;
  band?: Product | null;
  length: number;
  width: number;
  qty: number;
  cuts: number;
  origin: keyof typeof origins;
  sides: string;
  supplied: boolean;
};
const valid = (n: number) => Number.isSafeInteger(n) && n >= 0;
function rounded(n: bigint, d = 1n) {
  const v = Number((n + d / 2n) / d);
  if (!valid(v)) throw Error("Valor fora da faixa suportada.");
  return v;
}
const percent = (n: number, bp: number) =>
  rounded(BigInt(n) * BigInt(bp), 10000n);
export function price(p: Piece, s: Settings) {
  const { length: l, width: w, qty, cuts, material, band, sides, origin } = p;
  if (
    ![l, w, qty, cuts].every((n) => valid(n) && n <= 2147483647) ||
    !l ||
    !w ||
    !qty
  )
    throw Error("Confira as medidas, unidades e cortes.");
  if (
    !material?.active ||
    !material.id ||
    !material.thickness ||
    !valid(material.rate)
  )
    throw Error("Selecione um MDF ativo.");
  if (
    !/^A?B?C?D?$/.test(sides) ||
    (sides && (!band?.id || !band.active || !valid(band.rate)))
  )
    throw Error("Selecione uma fita ativa.");
  if (
    !Object.prototype.hasOwnProperty.call(origins, origin) ||
    ![s.cut, s.scrap, s.sheet].every(valid)
  )
    throw Error("Confira a origem e os parâmetros.");
  const mm = [...sides].reduce((a, c) => a + ("AB".includes(c) ? l : w), 0);
  const base =
    origin === "client"
      ? 0
      : rounded(BigInt(l) * BigInt(w) * BigInt(material.rate), 1000000n);
  const extra = origin === "client" ? 0 : percent(base, s[origin]);
  const cutting = rounded(BigInt(cuts) * BigInt(s.cut));
  const tape =
    p.supplied || !sides ? 0 : rounded(BigInt(mm) * BigInt(band!.rate), 1000n);
  const unit = rounded(
    BigInt(base) + BigInt(extra) + BigInt(cutting) + BigInt(tape),
  );
  return {
    ...p,
    material: { ...material },
    band: sides && band ? { ...band } : null,
    area: (l * w) / 1000000,
    meters: mm / 1000,
    base,
    extra,
    cutting,
    tape,
    unit,
    amount: rounded(BigInt(unit) * BigInt(qty)),
  };
}
export type Line = ReturnType<typeof price>;
export function calculate(items: Piece[], s: Settings, discount: number) {
  if (!items.length) throw Error("Adicione pelo menos uma peça.");
  if (!valid(discount) || !valid(s.cap) || s.cap > 10000 || discount > s.cap)
    throw Error("Desconto fora do limite permitido.");
  const lines = items.map((p) => price(p, s));
  const subtotal = rounded(
    lines.reduce((sum, line) => sum + BigInt(line.amount), 0n),
  );
  const reduction = percent(subtotal, discount);
  return {
    lines,
    subtotal,
    reduction,
    total: subtotal - reduction,
    discount,
    settings: { ...s },
  };
}
