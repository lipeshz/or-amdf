export type Product = {
  id: string;
  name: string;
  rate: number;
  active: boolean;
  thickness?: number;
};
export type Settings = {
  id: string;
  cut: number;
  scrap: number;
  sheet: number;
  cap: number;
};
export type Customer = { id: string; name: string; phone: string };
export type Quote = {
  id: string;
  number: number;
  customer_id: string;
  customer_name: string;
  phone: string;
  status: "Pendente" | "Aprovado" | "Recusado";
  created_at: string;
  approved_at: string | null;
  total: number;
  subtotal: number;
  reduction: number;
  discount: number;
  settings: Settings;
};
export const digits = (v: string) => v.replace(/\D/g, "");
export function integer(v: string, zero = false) {
  if (!/^\d+$/.test(v) || Number(v) < (zero ? 0 : 1) || Number(v) > 2147483647)
    throw Error(
      zero
        ? "Informe um inteiro não negativo."
        : "Informe um inteiro positivo.",
    );
  return Number(v);
}
export function decimal(v: string) {
  if (!/^\d{1,10}([.,]\d{1,2})?$/.test(v))
    throw Error("Use um valor não negativo com até duas casas decimais.");
  const [a, b = ""] = v.split(/[.,]/);
  return Number(a) * 100 + Number(b.padEnd(2, "0"));
}
export const format = (n: number) => (n / 100).toFixed(2).replace(".", ",");
export const money = (n: number) =>
  "R$ " +
  Math.trunc(n / 100).toLocaleString("pt-BR") +
  "," +
  String(n % 100).padStart(2, "0");
export const matches = (name: string, q: string) =>
  name.toLowerCase().includes(q.trim().toLowerCase());
export const productName = (p: Product) =>
  p.name + (p.thickness ? " · " + p.thickness + " mm" : "");
