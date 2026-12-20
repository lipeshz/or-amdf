import { useState } from "react";
import { router } from "expo-router";
import { list, useData } from "../../../src/data";
import { matches } from "../../../src/models";
import { Page, Field, Btn } from "../../../src/ui";
import { History } from "../../../src/history";
const load = () => list("quotes");
export default function Quotes() {
  const { data, feedback } = useData(load);
  const [q, Q] = useState("");
  return (
    <Page title="Orçamentos">
      <Btn primary label="+ Novo orçamento" on={() => router.push("/new")} />
      <Field label="Cliente ou número" value={q} onChangeText={Q} />
      {feedback}
      {data && (
        <History
          rows={data.filter(
            (x) => matches(x.customer_name, q) || matches("#" + x.number, q),
          )}
        />
      )}
    </Page>
  );
}
