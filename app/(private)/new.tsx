import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { Contact, Directory, validate, type Client } from "../../src/customers";
import { useData } from "../../src/data";
import {
  Btn,
  Page,
  Row,
  Title,
  Box,
  Field,
  Label,
  confirm,
  message,
  useTask,
} from "../../src/ui";
import { Editor, Breakdown } from "../../src/pieces";
import { calculate, type Piece } from "../../src/domain/pricing";
import { decimal, format } from "../../src/models";
import { issue, options, Summary } from "../../src/quotes";

export default function New() {
  const { customer } = useLocalSearchParams<{ customer?: string }>();
  const { data, feedback, refresh } = useData(options);
  return data ? (
    <Builder
      data={data}
      customer={customer}
      refresh={refresh}
      feedback={feedback}
    />
  ) : (
    <Page back title="Novo orçamento">
      {feedback}
    </Page>
  );
}
function Builder({
  data,
  customer,
  refresh,
  feedback,
}: {
  data: Awaited<ReturnType<typeof options>>;
  customer?: string;
  refresh: () => void;
  feedback: React.ReactNode;
}) {
  const [id] = useState(randomUUID);
  const [client, C] = useState<Client | undefined>(() =>
    data.clients.find((c) => c.id === customer),
  );
  const [ready, R] = useState(!!client),
    [items, I] = useState<Piece[]>([]),
    [index, E] = useState<number>(),
    [discount, D] = useState("0");
  const [review, V] = useState(false);
  const { run, busy, spinner } = useTask();
  const selected = client?.id
    ? data.clients.find((c) => c.id === client.id)
    : client;
  if (!ready || !selected)
    return (
      <Page key="client" back title="Escolher cliente">
        {client && !client.id ? (
          <Box>
            <Contact c={client} set={C} rows={data.clients} />
            <Label>O cadastro será criado ao salvar o orçamento.</Label>
            <Btn
              primary
              label="Continuar"
              on={() =>
                run(async () => {
                  validate(client);
                  R(true);
                })
              }
            />
            <Btn label="Buscar existente" on={() => C(undefined)} />
          </Box>
        ) : (
          <>
            <Btn
              primary
              label="+ Novo cliente"
              on={() => C({ name: "", phone: "" })}
            />
            <Directory
              rows={data.clients}
              select={(c) => {
                C(c);
                R(true);
              }}
            />
          </>
        )}
      </Page>
    );
  if (index !== undefined)
    return (
      <Page key="editor" title={items[index] ? "Editar peça" : "Nova peça"}>
        <Editor
          options={data}
          initial={items[index]}
          cancel={() => E(undefined)}
          save={(p) => {
            const copy = items.slice();
            copy[index] = p;
            I(copy);
            E(undefined);
          }}
        />
      </Page>
    );
  const updated = items.map((p) => ({
    ...p,
    material: data.materials.find((m) => m.id === p.material.id) ?? {
      ...p.material,
      active: false,
    },
    band: data.bands.find((b) => b.id === p.band?.id),
  }));
  let result: ReturnType<typeof calculate> | undefined,
    warning = "";
  try {
    result = calculate(updated, data.settings, decimal(discount));
  } catch (e) {
    warning = message(e);
  }
  return (
    <Page
      key={review ? "review" : "items"}
      back
      title={review ? "Revisar orçamento" : "Peças do orçamento"}
    >
      {feedback}
      <Box>
        <Title>{selected.name}</Title>
        <Label>{selected.phone}</Label>
        {!review && <Btn label="Trocar cliente" on={() => R(false)} />}
      </Box>
      {!review && (
        <Btn primary label="+ Adicionar peça" on={() => E(items.length)} />
      )}
      {items.map((p, i) => (
        <Box key={i}>
          {result ? (
            <Breakdown p={result.lines[i]} />
          ) : (
            <Label>
              {p.qty} × {p.material.name} · {p.length} × {p.width} mm
            </Label>
          )}
          {!review && (
            <Row>
              <Btn label="Editar" on={() => E(i)} />
              <Btn
                label="Remover"
                on={() =>
                  confirm("Remover peça?", () =>
                    I(items.filter((_, j) => i !== j)),
                  )
                }
              />
            </Row>
          )}
        </Box>
      ))}
      {!!items.length && (
        <Box>
          <Field
            label={"Desconto (%) · máximo " + format(data.settings.cap) + "%"}
            value={discount}
            inputMode="decimal"
            onChangeText={D}
          />
        </Box>
      )}
      {result ? <Summary q={result} /> : <Label>{warning}</Label>}
      {spinner}
      {review ? (
        <>
          <Btn
            primary
            label="Confirmar e salvar"
            disabled={busy || !result}
            on={() =>
              run(async () => {
                if (!result) return;
                const saved = await issue(id, selected, result);
                router.replace({ pathname: "/detail", params: { id: saved } });
              })
            }
          />
          <Btn disabled={busy} label="Voltar às peças" on={() => V(false)} />
          <Btn
            disabled={busy}
            label="Atualizar preços"
            on={() => {
              refresh();
              V(false);
            }}
          />
        </>
      ) : (
        <Btn
          primary
          disabled={!result}
          label="Revisar orçamento"
          on={() => V(true)}
        />
      )}
    </Page>
  );
}
