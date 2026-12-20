import { useState, useCallback } from "react";
import { router } from "expo-router";
import { list, useData } from "../../../src/data";
import { Box, Btn, Field, Label, Page, Row, Title } from "../../../src/ui";
import { matches, money, productName } from "../../../src/models";
export default function Catalog() {
  const [wood, W] = useState(true),
    [q, Q] = useState(""),
    [size, S] = useState("");
  const { data, feedback } = useData(
    useCallback(() => list(wood ? "mdf_materials" : "edge_bands"), [wood]),
  );
  const items = data?.filter(
    (p) =>
      !!p.thickness === wood &&
      matches(p.name, q) &&
      (!wood || !size || Number(size) === p.thickness),
  );
  const open = (id?: string) =>
    router.push({
      pathname: "/product",
      params: { kind: wood ? "mdf" : "band", ...(id ? { id } : {}) },
    });
  return (
    <Page title="Catálogo">
      <Row>
        <Btn label="MDF" primary={wood} on={() => W(true)} />
        <Btn label="Fitas" primary={!wood} on={() => W(false)} />
      </Row>
      <Box>
        <Field label="Buscar padrão" value={q} onChangeText={Q} />
        {wood && (
          <Field
            label="Filtrar espessura (mm)"
            inputMode="numeric"
            value={size}
            onChangeText={S}
          />
        )}
        <Btn
          primary
          label={wood ? "+ Cadastrar MDF" : "+ Cadastrar fita"}
          on={() => open()}
        />
      </Box>
      {feedback}
      {items?.length === 0 && <Label>Nenhum padrão encontrado.</Label>}
      {items?.map((p) => (
        <Box key={p.id}>
          <Title>{productName(p)}</Title>
          <Label>
            {money(p.rate)} / {wood ? "m²" : "m"} ·{" "}
            {p.active ? "Ativo" : "Inativo"}
          </Label>
          <Btn label="Editar" on={() => open(p.id)} />
        </Box>
      ))}
    </Page>
  );
}
