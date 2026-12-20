import { router } from "expo-router";
import { list, useData } from "../../../src/data";
import { Directory } from "../../../src/customers";
import { Page, Btn } from "../../../src/ui";
const load = () => list("customers");
export default function Customers() {
  const { data, feedback } = useData(load);
  return (
    <Page title="Clientes">
      <Btn primary label="+ Novo cliente" on={() => router.push("/customer")} />
      {feedback}
      {data && (
        <Directory
          rows={data}
          select={(c) =>
            router.push({ pathname: "/customer", params: { id: c.id } })
          }
        />
      )}
    </Page>
  );
}
