/**
 * _layout.tsx — Navegación principal
 *
 * 4 tabs: Home | Plantaciones | Entregas | Árbol
 * Botón ⚙️ configuración en el header (fuera de los tabs)
 */

import { Tabs, useRouter } from "expo-router";
import { TouchableOpacity, View, StyleSheet, ViewStyle, TextStyle, Text } from "react-native";

// ─── Colores (misma paleta que family.tsx) ────────────────────────────────────
const C = {
  bg: "#0f172a",
  card: "#1e293b",
  border: "#334155",
  text: "#f1f5f9",
  subtext: "#94a3b8",
  green: "#16a34a",
  purple: "#7c3aed",
  amber: "#f59e0b",
  tabBg: "#0d1b2e",
} as const;

// ─── Íconos SVG simples como texto/emoji ──────────────────────────────────────
// Si después querés usar @expo/vector-icons, reemplazá estos por íconos reales

function IconHome({ color }: { color: string }) {
  return <Text style={{ fontSize: 20, color }}>🏠</Text>;
}
function IconPlant({ color }: { color: string }) {
  return <Text style={{ fontSize: 20, color }}>🌿</Text>;
}
function IconDelivery({ color }: { color: string }) {
  return <Text style={{ fontSize: 20, color }}>📦</Text>;
}
function IconTree({ color }: { color: string }) {
  return <Text style={{ fontSize: 20, color }}>🌳</Text>;
}

// ─── Botón de configuración ───────────────────────────────────────────────────

function SettingsButton() {
  const router = useRouter();
  return (
    <TouchableOpacity
      onPress={() => router.push("/settingss" as any)}
      style={vStyles.settingsBtn}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
    >
      <Text style={tStyles.settingsIcon}>⚙️</Text>
    </TouchableOpacity>
  );
}

// ─── Layout ───────────────────────────────────────────────────────────────────

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        // Header global
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerTitleStyle: { fontWeight: "700", fontSize: 16, color: C.text },
        headerShadowVisible: false,
        headerRight: () => <SettingsButton />,

        // Tab bar
        tabBarStyle: {
          backgroundColor: C.tabBg,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 56,
          paddingBottom: 8,
          paddingTop: 4,
        },
        tabBarActiveTintColor: C.green,
        tabBarInactiveTintColor: C.subtext,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          marginTop: 2,
        },
      }}
    >
      {/* ── Tab 1: Home ── */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarLabel: "Home",
          tabBarIcon: ({ color }) => <IconHome color={color} />,
          headerTitle: "JackOG 🌱",
        }}
      />

      {/* ── Tab 2: Plantaciones ── */}
      <Tabs.Screen
        name="plantaciones"
        options={{
          title: "Plantaciones",
          tabBarLabel: "Plantas",
          tabBarIcon: ({ color }) => <IconPlant color={color} />,
          headerTitle: "Plantaciones",
        }}
      />

      {/* ── Tab 3: Entregas ── */}
      <Tabs.Screen
        name="entregas"
        options={{
          title: "Entregas",
          tabBarLabel: "Entregas",
          tabBarIcon: ({ color }) => <IconDelivery color={color} />,
          headerTitle: "Entregas",
        }}
      />

      {/* ── Tab 4: Árbol ── */}
      <Tabs.Screen
        name="family"
        options={{
          title: "Árbol",
          tabBarLabel: "Árbol",
          tabBarIcon: ({ color }) => <IconTree color={color} />,
          headerTitle: "Árbol Genealógico",
          // Ocultamos el header del layout porque family.tsx tiene el suyo
          headerShown: false,
        }}
      />




      <Tabs.Screen
        name="tasks"
        options={{
          title: "Tareas",
          tabBarLabel: "Tareas",
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📋</Text>,
          headerTitle: "Tareas",
        }}
      />

      {/* Pantallas que NO aparecen en los tabs */}
      <Tabs.Screen
        name="settingss"
        options={{
          href: null, // oculta del tab bar
          headerTitle: "Configuración",
        }}
      />
    </Tabs>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const vStyles = StyleSheet.create<Record<string, ViewStyle>>({
  settingsBtn: {
    marginRight: 16,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
});

const tStyles = StyleSheet.create<Record<string, TextStyle>>({
  settingsIcon: {
    fontSize: 16,
  },
});