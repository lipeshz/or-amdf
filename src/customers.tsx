import { useState } from "react";
import { Box, Btn, Field, Label } from "./ui";
import { digits, matches, type Customer } from "./models";
export type Client = Omit<Customer, "id"> & { id?: string };
export function validate(c: Client) {
  if (!c.name.trim() || !digits(c.phone))
    throw Error("Preencha nome e telefone.");
}
export function Directory({
  rows,
  select,
}: {
  rows: Customer[];
  select: (c: Customer) => void;
}) {
  const [q, Q] = useState("");
  const result = rows.filter(
    (c) =>
      matches(c.name, q) ||
      (!!digits(q) && digits(c.phone).includes(digits(q))),
  );
  return (
    <Box>
      <Field label="Buscar por nome ou telefone" value={q} onChangeText={Q} />
      {!result.length && <Label>Nenhum cliente encontrado.</Label>}
      {result.map((c) => (
        <Btn key={c.id} label={c.name + " · " + c.phone} on={() => select(c)} />
      ))}
    </Box>
  );
}
export function Contact({
  c,
  set,
  rows,
}: {
  c: Client;
  set: (v: Client) => void;
  rows: Customer[];
}) {
  const duplicate = rows.find(
    (x) => x.id !== c.id && digits(x.phone) === digits(c.phone),
  );
  return (
    <>
      <Field
        label="Nome do cliente"
        value={c.name}
        onChangeText={(name) => set({ ...c, name })}
      />
      <Field
        label="Telefone ou WhatsApp"
        inputMode="tel"
        value={c.phone}
        onChangeText={(phone) => set({ ...c, phone })}
      />
      {duplicate && (
        <Label>
          Atenção! Este telefone já consta no cadastro de {duplicate.name}.
        </Label>
      )}
    </>
  );
}
