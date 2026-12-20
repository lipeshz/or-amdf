import { router } from "expo-router";
import { Text, View } from "react-native";
import { db } from "../../../src/supabase";
import { list, single, useData } from "../../../src/data";
import { Page, Btn, Title, Row, confirm, useTask } from "../../../src/ui";
import { History } from "../../../src/history";
async function load() {
  const [shop, quotes] = await Promise.all([
    single("workshops"),
    list("quotes", undefined, 4),
  ]);
  return { shop, quotes };
}
export default function Home() {
  const { data, feedback } = useData(load);
  const { run, spinner } = useTask();
  return (
    <Page title="Orça MDF">
      {feedback}
      {data && (
        <>
          <View className="rounded-3xl bg-slate-900 p-5 gap-4">
            <Text className="font-bold tracking-widest text-amber-400">
              MARCENARIA
            </Text>
            <Text className="text-3xl font-bold text-white">
              {data.shop.name}
            </Text>
            <Btn
              primary
              label="+ Novo orçamento"
              on={() => router.push("/new")}
            />
          </View>
          <Row>
            <Btn
              label="Cadastrar cliente"
              on={() => router.push("/customer")}
            />
            <Btn label="Catálogo" on={() => router.push("/catalog")} />
            <Btn label="Estatísticas" on={() => router.push("/statistics")} />
            <Btn label="Configurações" on={() => router.push("/settings")} />
          </Row>
          <Title>Orçamentos recentes</Title>
          <History rows={data.quotes} />
          <Btn label="Ver todos" on={() => router.push("/quotes")} />
        </>
      )}
      {spinner}
      <Btn
        label="Sair"
        on={() =>
          confirm("Sair desta conta?", () =>
            run(async () => {
              const { error } = await db.auth.signOut({ scope: "local" });
              if (error) throw error;
            }),
          )
        }
      />
    </Page>
  );
}
