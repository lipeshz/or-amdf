import { router } from "expo-router";
import { Box, Btn, Label, Title } from "./ui";
import { money, type Quote } from "./models";
export const date = (v: string) => new Date(v).toLocaleDateString("pt-BR");
export function History({ rows }: { rows: Quote[] }) {
  if (!rows.length) return <Label>Nenhum orçamento encontrado.</Label>;
  return (
    <>
      {rows.map((q) => (
        <Box key={q.id}>
          <Label>
            #{q.number} · {date(q.created_at)} · {q.status}
          </Label>
          <Title>{q.customer_name}</Title>
          <Btn
            label={"Ver orçamento · " + money(q.total)}
            on={() =>
              router.push({ pathname: "/detail", params: { id: q.id } })
            }
          />
        </Box>
      ))}
    </>
  );
}
