import { useCallback, useState } from "react";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { change, list, useData } from "../../src/data";
import { Box, Btn, Label, Page, Title, useTask } from "../../src/ui";
import { Contact, validate, type Client } from "../../src/customers";
import { History } from "../../src/history";
export default function CustomerPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [key] = useState(randomUUID);
  const [draft, D] = useState<Client | null>(
    id ? null : { name: "", phone: "" },
  );
  const { run, busy, spinner } = useTask();
  const { data, feedback, refresh } = useData(
    useCallback(async () => {
      const rows = await list("customers");
      const c = rows.find((x) => x.id === id);
      if (id && !c) throw Error("Cliente não encontrado.");
      return {
        rows,
        c,
        history: id ? await list("quotes", ["customer_id", id]) : [],
      };
    }, [id]),
  );
  return (
    <Page back title={id ? "Cliente" : "Novo cliente"}>
      {feedback}
      {data &&
        (draft ? (
          <Box>
            <Contact c={draft} set={D} rows={data.rows} />
            {spinner}
            <Btn
              primary
              disabled={busy}
              label="Salvar cliente"
              on={() =>
                run(async () => {
                  validate(draft);
                  await change(
                    "customers",
                    id ?? key,
                    { name: draft.name.trim(), phone: draft.phone.trim() },
                    !id,
                  );
                  if (id) {
                    D(null);
                    refresh();
                  } else router.back();
                })
              }
            />
          </Box>
        ) : (
          data.c && (
            <>
              <Box>
                <Title>{data.c.name}</Title>
                <Label>{data.c.phone}</Label>
                <Btn
                  primary
                  label="+ Novo orçamento"
                  on={() =>
                    router.push({ pathname: "/new", params: { customer: id } })
                  }
                />
                <Btn label="Editar cadastro" on={() => D(data.c!)} />
              </Box>
              <Title>Histórico</Title>
              <History rows={data.history} />
            </>
          )
        ))}
    </Page>
  );
}
