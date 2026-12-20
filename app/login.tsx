import { useState } from "react";
import { Alert } from "react-native";
import { db } from "../src/supabase";
import { Box, Btn, Field, Label, Page, useTask } from "../src/ui";
export default function Login() {
  const [email, E] = useState(""),
    [pass, P] = useState(""),
    [show, S] = useState(false),
    [code, C] = useState(""),
    [reset, R] = useState(false);
  const { busy, spinner, run } = useTask();
  const address = email.trim();
  async function submit() {
    if (!address || !pass) throw Error("Preencha e-mail e senha.");
    if (reset) {
      const { error } = await db.auth.verifyOtp({
        email: address,
        token: code.trim(),
        type: "recovery",
      });
      if (error) throw error;
      const result = await db.auth.updateUser({ password: pass });
      if (result.error) {
        await db.auth.signOut({ scope: "local" });
        throw result.error;
      }
      Alert.alert("Senha atualizada");
    } else {
      const { error } = await db.auth.signInWithPassword({
        email: address,
        password: pass,
      });
      if (error) throw error;
    }
  }
  return (
    <Page title="Orça MDF">
      <Box>
        <Label>
          {reset
            ? "Informe o código enviado por e-mail."
            : "Entre na sua marcenaria"}
        </Label>
        <Field
          label="E-mail"
          autoCapitalize="none"
          inputMode="email"
          value={email}
          onChangeText={E}
        />
        {reset && (
          <Field
            label="Código"
            inputMode="numeric"
            value={code}
            onChangeText={C}
          />
        )}
        <Field
          label={reset ? "Nova senha" : "Senha"}
          value={pass}
          onChangeText={P}
          secureTextEntry={!show}
          autoCapitalize="none"
        />
        <Btn
          label={show ? "Ocultar senha" : "Mostrar senha"}
          on={() => S(!show)}
        />
        {spinner}
        <Btn
          primary
          disabled={busy}
          label={reset ? "Atualizar senha" : "Entrar"}
          on={() => run(submit)}
        />
        <Btn
          label={reset ? "Voltar ao login" : "Esqueci a senha"}
          on={() =>
            run(async () => {
              if (reset) {
                R(false);
                P("");
                return;
              }
              if (!address) throw Error("Informe seu e-mail.");
              const { error } = await db.auth.resetPasswordForEmail(address);
              if (error) throw error;
              P("");
              S(false);
              R(true);
            })
          }
        />
      </Box>
    </Page>
  );
}
