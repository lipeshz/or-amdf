import { useCallback } from "react";
import { Share } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { change, useData } from "../../src/data";
import { details, Summary } from "../../src/quotes";
import { Breakdown } from "../../src/pieces";
import { date } from "../../src/history";
import { format, money, productName } from "../../src/models";
import {
  Page,
  Title,
  Box,
  Row,
  Btn,
  Label,
  useTask,
  confirm,
} from "../../src/ui";
export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, feedback, refresh } = useData(
    useCallback(() => details(id), [id]),
  );
  const { run, spinner, busy } = useTask();
  const q = data?.quote;
  return (
    <Page back title={q ? "Orçamento #" + q.number : "Orçamento"}>
      {feedback}
      {q && data && (
        <>
          <Box>
            <Title>{q.customer_name}</Title>
            <Label>
              {q.phone} · {date(q.created_at)}
            </Label>
            <Label>
              {q.status}
              {q.approved_at ? " em " + date(q.approved_at) : ""}
            </Label>
            <Row>
              {["Pendente", "Aprovado", "Recusado"].map((status) => (
                <Btn
                  key={status}
                  label={status}
                  primary={q.status === status}
                  disabled={busy}
                  on={() => {
                    if (q.status !== status)
                      confirm("Alterar para " + status + "?", () =>
                        run(async () => {
                          await change("quotes", q.id, { status });
                          refresh();
                        }),
                      );
                  }}
                />
              ))}
            </Row>
            {spinner}
          </Box>
          {data.lines.map((p, i) => (
            <Box key={i}>
              <Breakdown p={p} />
            </Box>
          ))}
          <Label>Limite na emissão · {format(q.settings.cap)}%</Label>
          <Summary q={q} />
          <Btn
            primary
            label="Compartilhar"
            on={() =>
              run(async () => {
                await Share.share({
                  message: [
                    "Orçamento #" + q.number + " · " + q.customer_name,
                    ...data.lines.map(
                      (p) =>
                        p.qty +
                        " × " +
                        productName(p.material) +
                        " · " +
                        p.length +
                        " × " +
                        p.width +
                        " mm · " +
                        money(p.amount),
                    ),
                    "Desconto " + money(q.reduction),
                    "Total " + money(q.total),
                  ].join("\n"),
                });
              })
            }
          />
        </>
      )}
    </Page>
  );
}
