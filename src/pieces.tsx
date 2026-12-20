import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Box, Btn, Label, Title, Row, Field, message } from "./ui";
import {
  integer,
  money,
  productName,
  matches,
  type Product,
  type Settings,
} from "./models";
import { price, origins, type Piece, type Line } from "./domain/pricing";

function Picker({
  options,
  value,
  select,
  wood = false,
}: {
  options: Product[];
  value?: Product | null;
  select: (v: Product) => void;
  wood?: boolean;
}) {
  const [query, Q] = useState(""),
    [open, O] = useState(!value);
  return (
    <>
      {value && (
        <Btn
          label={
            productName(value) +
            " · " +
            money(value.rate) +
            (wood ? "/m²" : "/m") +
            " · Trocar"
          }
          on={() => O(!open)}
        />
      )}
      {open && (
        <>
          <Field
            label={wood ? "Buscar MDF" : "Buscar fita"}
            value={query}
            onChangeText={Q}
          />
          {options
            .filter((x) => matches(productName(x), query))
            .map((x) => (
              <Btn
                key={x.id}
                label={
                  productName(x) + " · " + money(x.rate) + (wood ? "/m²" : "/m")
                }
                on={() => {
                  select(x);
                  O(false);
                }}
              />
            ))}
          {!options.length && (
            <Btn
              label={wood ? "Cadastrar MDF" : "Cadastrar fita"}
              on={() =>
                router.push({
                  pathname: "/product",
                  params: { kind: wood ? "mdf" : "band" },
                })
              }
            />
          )}
        </>
      )}
    </>
  );
}

function Sides({ value, set }: { value: string; set: (v: string) => void }) {
  const button = (id: string) => {
    const selected = value.includes(id);
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={"Lado " + id}
        onPress={() =>
          set(selected ? value.replace(id, "") : [...value, id].sort().join(""))
        }
        style={{
          backgroundColor: selected ? "#fbbf24" : "#475569",
          borderRadius: 9,
          minWidth: 48,
          minHeight: 44,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{ color: selected ? "#0f172a" : "white", fontWeight: "bold" }}
        >
          {id}
          {selected ? " ✓" : ""}
        </Text>
      </Pressable>
    );
  };
  return (
    <View className="gap-1">
      {button("A")}
      <View className="flex-row gap-1">
        {button("C")}
        <View className="flex-1 rounded-lg bg-amber-100 items-center justify-center py-6">
          <Text className="text-amber-950">A/B · comprimento</Text>
          <Text className="text-amber-950">C/D · largura</Text>
        </View>
        {button("D")}
      </View>
      {button("B")}
      <Row>
        <Btn label="Todos" on={() => set("ABCD")} />
        <Btn label="Sem fita" on={() => set("")} />
      </Row>
    </View>
  );
}
export function Breakdown({ p }: { p: Line }) {
  return (
    <>
      <Title>
        {p.qty} × {productName(p.material)}
      </Title>
      <Label>
        {p.length} × {p.width} mm ·{" "}
        {p.area.toLocaleString("pt-BR", { maximumFractionDigits: 6 })} m² ·{" "}
        {origins[p.origin]}
      </Label>
      <Label>
        MDF a {money(p.material.rate)}/m² · {money(p.base)}
      </Label>
      <Label>
        Adicional · {money(p.extra)} / {p.cuts} cortes · {money(p.cutting)}
      </Label>
      {p.band ? (
        <Label>
          Fita {p.band.name} {p.supplied ? "do cliente" : ""} · {p.sides} ·{" "}
          {p.meters.toLocaleString("pt-BR")} m a {money(p.band.rate)}/m ·{" "}
          {money(p.tape)}
        </Label>
      ) : (
        <Label>Sem fita</Label>
      )}
      <Title>
        {money(p.unit)} un. · {money(p.amount)}
      </Title>
    </>
  );
}

export type Options = {
  materials: Product[];
  bands: Product[];
  settings: Settings;
};
export function Editor({
  initial,
  options,
  save,
  cancel,
}: {
  initial?: Piece;
  options: Options;
  save: (v: Piece) => void;
  cancel: () => void;
}) {
  const [material, M] = useState(initial?.material),
    [band, B] = useState(initial?.band);
  const [length, L] = useState(String(initial?.length ?? "")),
    [width, W] = useState(String(initial?.width ?? "")),
    [qty, Q] = useState(String(initial?.qty ?? 1)),
    [cuts, C] = useState(String(initial?.cuts ?? ""));
  const [origin, O] = useState(initial?.origin),
    [sides, S] = useState(initial?.sides ?? ""),
    [supplied, F] = useState(initial?.supplied ?? false);
  let line: Line | undefined,
    warning = "";
  try {
    if (!material || !origin) throw Error("Selecione o MDF e a origem.");
    line = price(
      {
        material,
        band: sides ? band : null,
        length: integer(length),
        width: integer(width),
        qty: integer(qty),
        cuts: integer(cuts, true),
        origin,
        sides,
        supplied: !!sides && supplied,
      },
      options.settings,
    );
  } catch (e) {
    warning = message(e);
  }
  return (
    <>
      <Box>
        <Title>Material</Title>
        <Picker wood options={options.materials} value={material} select={M} />
        <Label>Origem do MDF</Label>
        <Row>
          {(Object.keys(origins) as (keyof typeof origins)[]).map((k) => (
            <Btn
              key={k}
              label={origins[k]}
              primary={origin === k}
              on={() => O(k)}
            />
          ))}
        </Row>
        <Field
          label="Comprimento (mm)"
          inputMode="numeric"
          value={length}
          onChangeText={L}
        />
        <Field
          label="Largura (mm)"
          inputMode="numeric"
          value={width}
          onChangeText={W}
        />
        <Field
          label="Quantidade"
          inputMode="numeric"
          value={qty}
          onChangeText={Q}
        />
        <Field
          label="Cortes por peça"
          inputMode="numeric"
          value={cuts}
          onChangeText={C}
        />
      </Box>
      <Box>
        <Title>Fita de borda</Title>
        <Label>Toque nos lados que recebem fita.</Label>
        <Sides value={sides} set={S} />
        {!!sides && (
          <>
            <Picker options={options.bands} value={band} select={B} />
            <Row>
              <Btn
                primary={!supplied}
                label="Da marcenaria"
                on={() => F(false)}
              />
              <Btn primary={supplied} label="Do cliente" on={() => F(true)} />
            </Row>
          </>
        )}
      </Box>
      <Box>
        {line ? <Breakdown p={line} /> : <Label>{warning}</Label>}
        <Btn
          primary
          disabled={!line}
          label={initial ? "Atualizar peça" : "Adicionar à lista"}
          on={() => line && save(line)}
        />
        <Btn label="Cancelar" on={cancel} />
      </Box>
    </>
  );
}
