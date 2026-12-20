import { useState } from "react";
import { Alert } from "react-native";
import { change, single, useData } from "../../src/data";
import { Box, Btn, Field, Page, useTask } from "../../src/ui";
import { decimal, format, type Settings } from "../../src/models";
const load = () => single("pricing_settings");
export default function SettingsPage() {
  const { data, feedback } = useData(load);
  return (
    <Page back title="Configurações">
      {feedback}
      {data && <Form s={data} />}
    </Page>
  );
}
function Form({ s }: { s: Settings }) {
  const [cut, C] = useState(format(s.cut)),
    [scrap, L] = useState(format(s.scrap)),
    [sheet, S] = useState(format(s.sheet)),
    [cap, D] = useState(format(s.cap));
  const { run, busy, spinner } = useTask();
  return (
    <Box>
      <Field
        label="Preço por corte (R$)"
        inputMode="decimal"
        value={cut}
        onChangeText={C}
      />
      <Field
        label="Adicional de sobra (%)"
        inputMode="decimal"
        value={scrap}
        onChangeText={L}
      />
      <Field
        label="Adicional de chapa inteira (%)"
        inputMode="decimal"
        value={sheet}
        onChangeText={S}
      />
      <Field
        label="Desconto máximo (%)"
        inputMode="decimal"
        value={cap}
        onChangeText={D}
      />
      {spinner}
      <Btn
        primary
        label="Salvar parâmetros"
        disabled={busy}
        on={() =>
          run(async () => {
            if (decimal(cap) > 10000)
              throw Error("Desconto não pode superar 100%.");
            await change("pricing_settings", s.id, {
              cut: decimal(cut),
              scrap: decimal(scrap),
              sheet: decimal(sheet),
              cap: decimal(cap),
            });
            Alert.alert("Configurações salvas");
          })
        }
      />
    </Box>
  );
}
