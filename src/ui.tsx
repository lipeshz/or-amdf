import { useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
type Children = { children?: ReactNode };
export const Label = ({ children }: Children) => (
  <Text className="text-base text-slate-700 dark:text-slate-200">
    {children}
  </Text>
);
export const Title = ({ children }: Children) => (
  <Text className="text-xl font-bold text-slate-950 dark:text-white">
    {children}
  </Text>
);
export const Box = ({ children }: Children) => (
  <View className="rounded-2xl bg-white p-4 gap-3 dark:bg-slate-800">
    {children}
  </View>
);
export const Row = ({ children }: Children) => (
  <View className="flex-row flex-wrap items-center gap-2">{children}</View>
);
export function Page({
  title,
  children,
  back = false,
}: Children & { title: string; back?: boolean }) {
  const dark = useColorScheme() === "dark";
  return (
    <SafeAreaView
      edges={
        back ? ["top", "left", "right", "bottom"] : ["top", "left", "right"]
      }
      style={{ flex: 1, backgroundColor: dark ? "#020617" : "#f5f5f4" }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 18, paddingBottom: 50, gap: 15 }}
        >
          {back && (
            <Pressable
              hitSlop={12}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/")
              }
            >
              <Label>‹ Voltar</Label>
            </Pressable>
          )}
          <Text className="text-3xl font-black tracking-tight text-slate-950 dark:text-white">
            {title}
          </Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Btn({
  label,
  on,
  primary = false,
  disabled = false,
}: {
  label: string;
  on: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={on}
      style={{ opacity: disabled ? 0.5 : 1 }}
      className={
        primary
          ? "bg-amber-400 rounded-xl py-3.5 px-4"
          : "bg-slate-200 dark:bg-slate-700 rounded-xl py-3.5 px-4"
      }
    >
      <Text
        className={
          primary
            ? "text-center font-bold text-slate-950"
            : "text-center font-bold text-slate-800 dark:text-white"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View className="gap-1">
      <Label>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        className="rounded-xl px-3 py-3 bg-stone-100 text-base text-slate-950 dark:bg-slate-900 dark:text-white border border-slate-300 dark:border-slate-600"
        {...props}
      />
    </View>
  );
}
export function message(e: unknown) {
  const m = (e as Error)?.message ?? "";
  if (/Invalid login/.test(m)) return "E-mail ou senha incorretos.";
  if (/token|otp/i.test(m)) return "Código inválido ou expirado.";
  if (/network|fetch/i.test(m))
    return "Verifique sua conexão e tente novamente.";
  if (/foreign key/i.test(m))
    return "Este registro já está em uso. Desative-o para preservar o histórico.";
  if (/no rows|0 rows|single JSON/.test(m))
    return "Registro indisponível. Atualize os dados ou confira seu vínculo com a marcenaria.";
  if (/password/i.test(m)) return "Verifique os requisitos da nova senha.";
  if (/duplicate key/i.test(m))
    return "Registro já cadastrado. Confira a lista.";
  return m || "Tente novamente.";
}
export function useTask() {
  const lock = useRef(false);
  const [busy, set] = useState(false);
  async function run(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    set(true);
    try {
      await fn();
    } catch (e) {
      Alert.alert("Não foi possível concluir", message(e));
    } finally {
      set(false);
      lock.current = false;
    }
  }
  return {
    run,
    busy,
    spinner: busy ? <ActivityIndicator color="#d97706" /> : null,
  };
}
export function confirm(title: string, on: () => void) {
  Alert.alert(title, undefined, [
    { text: "Cancelar" },
    { text: "Confirmar", style: "destructive", onPress: on },
  ]);
}
