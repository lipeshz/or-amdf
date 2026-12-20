import { Text, View } from "react-native";
import { db } from "../../src/supabase";
import { money } from "../../src/models";
import { useData } from "../../src/data";
import { Page, Label, Btn } from "../../src/ui";
async function sales() {
  const { data, error } = await db.rpc("sales");
  if (error) throw error;
  return Number(data);
}
export default function Statistics() {
  const { data, feedback, refresh } = useData(sales);
  return (
    <Page back title="Estatísticas">
      {feedback}
      {data !== undefined && (
        <View className="bg-slate-900 gap-4 rounded-3xl p-6">
          <Text className="text-lg text-white">Vendas aprovadas</Text>
          <Text className="text-4xl text-amber-400 font-bold">
            {money(data)}
          </Text>
          <Text className="text-slate-300">Últimos 30 dias</Text>
        </View>
      )}
      <Label>
        Soma dos valores após descontos pela data de aprovação. Não representa
        pagamentos recebidos.
      </Label>
      <Btn label="Atualizar" on={refresh} />
    </Page>
  );
}
