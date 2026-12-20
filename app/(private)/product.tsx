import { useState, useCallback } from "react";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { change, remove, single, useData } from "../../src/data";
import { Box, Btn, Field, Page, confirm, useTask } from "../../src/ui";
import { decimal, format, integer, type Product } from "../../src/models";
export default function ProductPage() {
  const { id, kind } = useLocalSearchParams<{ id?: string; kind: string }>();
  const wood = kind === "mdf";
  const { data, feedback } = useData(
    useCallback(
      async () =>
        id ? single(wood ? "mdf_materials" : "edge_bands", id) : null,
      [wood, id],
    ),
  );
  return (
    <Page back title={wood ? "Material MDF" : "Fita de borda"}>
      {feedback}
      {data !== undefined && <Form p={data} wood={wood} />}
    </Page>
  );
}
function Form({ p, wood }: { p: Product | null; wood: boolean }) {
  const [id] = useState(() => p?.id ?? randomUUID()),
    [name, N] = useState(p?.name ?? ""),
    [rate, R] = useState(p ? format(p.rate) : ""),
    [size, S] = useState(String(p?.thickness ?? "")),
    [active, A] = useState(p?.active ?? true);
  const { run, spinner, busy } = useTask();
  return (
    <Box>
      <Field label="Cor ou padrão" value={name} onChangeText={N} />
      {wood && (
        <Field
          label="Espessura (mm)"
          inputMode="numeric"
          value={size}
          onChangeText={S}
        />
      )}
      <Field
        label={wood ? "Preço por m² (R$)" : "Preço por metro (R$)"}
        inputMode="decimal"
        value={rate}
        onChangeText={R}
      />
      <Btn
        label={active ? "Ativo · desativar" : "Inativo · ativar"}
        on={() => A(!active)}
      />
      {spinner}
      <Btn
        primary
        label="Salvar"
        disabled={busy}
        on={() =>
          run(async () => {
            if (!name.trim()) throw Error("Informe a cor ou padrão.");
            await change(
              wood ? "mdf_materials" : "edge_bands",
              id,
              {
                name: name.trim(),
                rate: decimal(rate),
                active,
                ...(wood ? { thickness: integer(size) } : {}),
              },
              !p,
            );
            router.back();
          })
        }
      />
      {p && wood && (
        <Btn
          label="Excluir material"
          on={() =>
            confirm("Excluir este material?", () =>
              run(async () => {
                await remove(id);
                router.back();
              }),
            )
          }
        />
      )}
    </Box>
  );
}
