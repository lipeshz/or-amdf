import { Tabs } from "expo-router";
import { useColorScheme, Text } from "react-native";
const tabs = [
  ["index", "Início", "⌂"],
  ["quotes", "Orçamentos", "≡"],
  ["customers", "Clientes", "◎"],
  ["catalog", "Catálogo", "▤"],
];
export default function Menu() {
  const dark = useColorScheme() === "dark";
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: dark ? "#fbbf24" : "#92400e",
        tabBarInactiveTintColor: dark ? "#cbd5e1" : "#475569",
        tabBarStyle: { backgroundColor: dark ? "#0f172a" : "white" },
      }}
    >
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color }) => (
              <Text style={{ color, fontSize: 22 }}>{icon}</Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
