/**
 * index.tsx — Home
 *
 * - Cards de resumen arriba (Tareas, Plantaciones, Madres, Esquejes, Plantas, Semillas)
 * - Panel dinámico abajo que cambia según la card seleccionada
 * - Por defecto muestra Tareas (conectado a Convex)
 * - Botón + flotante → bottom sheet para agregar madre/esqueje/planta
 */

import React, { useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StyleSheet,
  TextInput,
  Alert,
  ViewStyle,
  TextStyle,
} from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc, Id } from "@/convex/_generated/dataModel";
import Ionicons from "@expo/vector-icons/build/Ionicons";

type Todo = Doc<"todos">;
type CardKey = "tareas" | "plantaciones" | "madres" | "esquejes" | "plantas" | "semillas";

const SHEET_H = 280;

// ─── Paleta ───────────────────────────────────────────────────────────────────

const C = {
  bg:        "#0f172a",
  card:      "#1e293b",
  cardAlt:   "#162032",
  border:    "#334155",
  text:      "#f1f5f9",
  subtext:   "#94a3b8",
  green:     "#16a34a",
  greenDim:  "#14532d",
  purple:    "#7c3aed",
  purpleDim: "#3b0764",
  amber:     "#f59e0b",
  amberDim:  "#78350f",
  blue:      "#0ea5e9",
  blueDim:   "#0c4a6e",
  teal:      "#0d9488",
  tealDim:   "#134e4a",
  rose:      "#f43f5e",
  roseDim:   "#4c0519",
  red:       "#ef4444",
  overlay:   "rgba(0,0,0,0.6)",
} as const;

// ─── Configuración de cards ───────────────────────────────────────────────────

const CARDS: { key: CardKey; label: string; icon: string; color: string; bg: string; value: number }[] = [
  { key: "tareas",       label: "Tareas",       icon: "📋", color: C.amber,  bg: C.amberDim,  value: 5  },
  { key: "plantaciones", label: "Plantaciones", icon: "🌿", color: C.purple, bg: C.purpleDim, value: 3  },
  { key: "madres",       label: "Madres",       icon: "🌱", color: C.green,  bg: C.greenDim,  value: 3  },
  { key: "esquejes",     label: "Esquejes",     icon: "✂️",  color: C.blue,   bg: C.blueDim,   value: 8  },
  { key: "plantas",      label: "Plantas",      icon: "🪴", color: C.teal,   bg: C.tealDim,   value: 12 },
  { key: "semillas",     label: "Semillas",     icon: "🫘", color: C.rose,   bg: C.roseDim,   value: 24 },
];

// Datos de ejemplo para paneles (después conectar a Convex)
const PANEL_DATA: Record<Exclude<CardKey, "tareas">, { icon: string; name: string; detail: string; color: string }[]> = {
  plantaciones: [
    { icon: "🌿", name: "Plantación A",      detail: "Vegetativo · 6 plantas",   color: C.purple },
    { icon: "🌸", name: "Plantación B",      detail: "Floración · 8 plantas",    color: C.purple },
    { icon: "🌱", name: "Plantación C",      detail: "Germinación · 4 plantas",  color: C.purple },
  ],
  madres: [
    { icon: "🌱", name: "OG Kush #1",        detail: "12 esquejes generados",    color: C.green  },
    { icon: "🌱", name: "White Widow #2",    detail: "8 esquejes generados",     color: C.green  },
    { icon: "🌱", name: "Northern Lights",   detail: "5 esquejes generados",     color: C.green  },
  ],
  esquejes: [
    { icon: "✂️",  name: "Esqueje OG-01",    detail: "Enraizando · 3 días",      color: C.blue   },
    { icon: "✂️",  name: "Esqueje WW-03",    detail: "Enraizando · 1 día",       color: C.blue   },
    { icon: "✂️",  name: "Esqueje NL-02",    detail: "Plantín · 12 días",        color: C.blue   },
  ],
  plantas: [
    { icon: "🪴", name: "Clone A2",          detail: "Floración · sem 3",        color: C.teal   },
    { icon: "🪴", name: "Clone B1",          detail: "Vegetativo · sem 6",       color: C.teal   },
    { icon: "🪴", name: "Clone A1",          detail: "Floración · sem 5",        color: C.teal   },
  ],
  semillas: [
    { icon: "🫘", name: "OG Kush",           detail: "10 unidades en stock",     color: C.rose   },
    { icon: "🫘", name: "White Widow",       detail: "8 unidades en stock",      color: C.rose   },
    { icon: "🫘", name: "Gorilla Glue",      detail: "6 unidades en stock",      color: C.rose   },
  ],
};

const ADD_OPTIONS = [
  { label: "Agregar Madre",   icon: "🌱", color: C.green,  subtitle: "Nueva planta madre para esquejes"   },
  { label: "Agregar Esqueje", icon: "✂️",  color: C.blue,   subtitle: "Corte de madre o planta destacada" },
  { label: "Agregar Planta",  icon: "🌿", color: C.purple, subtitle: "Plantín, vegetativo o floración"    },
];

// ─── TodoItem ─────────────────────────────────────────────────────────────────

interface TodoItemProps {
  item: Todo;
  onToggle: (id: Id<"todos">) => void;
  onDelete: (id: Id<"todos">) => void;
  onEdit:   (todo: Todo) => void;
  isEditing: boolean;
  editText: string;
  onEditTextChange: (text: string) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
}

function TodoItem({
  item, onToggle, onDelete, onEdit,
  isEditing, editText, onEditTextChange, onSaveEdit, onCancelEdit,
}: TodoItemProps) {
  return (
    <View style={vStyles.todoItem}>
      <TouchableOpacity
        style={[vStyles.checkbox, { borderColor: item.isCompleted ? C.green : C.border }]}
        onPress={() => onToggle(item._id)}
        activeOpacity={0.7}
      >
        {item.isCompleted && (
          <View style={vStyles.checkboxFill}>
            <Ionicons name="checkmark" size={13} color="#fff" />
          </View>
        )}
      </TouchableOpacity>

      {isEditing ? (
        <View style={vStyles.editContainer}>
          <TextInput
            style={vStyles.editInput}
            value={editText}
            onChangeText={onEditTextChange}
            autoFocus
            multiline
            placeholder="Editá la tarea..."
            placeholderTextColor={C.subtext}
          />
          <View style={vStyles.editButtons}>
            <TouchableOpacity style={[vStyles.editBtn, { backgroundColor: C.green + "22", borderColor: C.green + "55" }]} onPress={onSaveEdit}>
              <Ionicons name="checkmark" size={13} color={C.green} />
              <Text style={[tStyles.editBtnTxt, { color: C.green }]}>Guardar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[vStyles.editBtn, { backgroundColor: C.border + "55", borderColor: C.border }]} onPress={onCancelEdit}>
              <Ionicons name="close" size={13} color={C.subtext} />
              <Text style={[tStyles.editBtnTxt, { color: C.subtext }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={vStyles.todoContent}>
          <Text
            style={[tStyles.todoText, item.isCompleted && tStyles.todoTextDone]}
            numberOfLines={2}
          >
            {item.text}
          </Text>
          <View style={vStyles.todoActions}>
            <TouchableOpacity
              style={[vStyles.actionBtn, { backgroundColor: C.amber + "22", borderColor: C.amber + "44" }]}
              onPress={() => onEdit(item)}
            >
              <Ionicons name="pencil" size={12} color={C.amber} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[vStyles.actionBtn, { backgroundColor: C.red + "22", borderColor: C.red + "44" }]}
              onPress={() => onDelete(item._id)}
            >
              <Ionicons name="trash" size={12} color={C.red} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

// ─── Panel dinámico ───────────────────────────────────────────────────────────

interface DynamicPanelProps {
  selected: CardKey;
  todos: Todo[] | undefined;
  newTodoText: string;
  onNewTodoTextChange: (t: string) => void;
  onAddTodo: () => void;
  editingId: Id<"todos"> | null;
  editText: string;
  onEditTextChange: (t: string) => void;
  onToggle: (id: Id<"todos">) => void;
  onDelete: (id: Id<"todos">) => void;
  onEdit:   (todo: Todo) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
}

function DynamicPanel({
  selected, todos,
  newTodoText, onNewTodoTextChange, onAddTodo,
  editingId, editText, onEditTextChange,
  onToggle, onDelete, onEdit, onSaveEdit, onCancelEdit,
}: DynamicPanelProps) {

  const card = CARDS.find((c) => c.key === selected)!;

  // Panel de tareas
  if (selected === "tareas") {
    return (
      <View style={vStyles.panel}>
        <View style={vStyles.panelHeader}>
          <Text style={tStyles.panelTitle}>📋 Tareas pendientes</Text>
          {todos && (
            <View style={[vStyles.panelBadge, { backgroundColor: C.amber + "33", borderColor: C.amber + "55" }]}>
              <Text style={[tStyles.panelBadgeTxt, { color: C.amber }]}>{todos.filter(t => !t.isCompleted).length} pendientes</Text>
            </View>
          )}
        </View>

        {/* Input */}
        <View style={vStyles.todoInputRow}>
          <TextInput
            style={vStyles.todoInput}
            value={newTodoText}
            onChangeText={onNewTodoTextChange}
            placeholder="Nueva tarea..."
            placeholderTextColor={C.subtext}
            onSubmitEditing={onAddTodo}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={[vStyles.todoAddBtn, { opacity: newTodoText.trim() ? 1 : 0.4 }]}
            onPress={onAddTodo}
            disabled={!newTodoText.trim()}
          >
            <Ionicons name="add" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Lista */}
        <ScrollView style={vStyles.panelScroll} showsVerticalScrollIndicator={false}>
          {todos === undefined ? (
            <Text style={tStyles.panelEmpty}>Cargando...</Text>
          ) : todos.length === 0 ? (
            <View style={vStyles.panelEmptyWrap}>
              <Text style={tStyles.panelEmptyIcon}>✅</Text>
              <Text style={tStyles.panelEmpty}>No hay tareas pendientes</Text>
            </View>
          ) : (
            todos.map((todo) => (
              <TodoItem
                key={todo._id}
                item={todo}
                onToggle={onToggle}
                onDelete={onDelete}
                onEdit={onEdit}
                isEditing={editingId === todo._id}
                editText={editText}
                onEditTextChange={onEditTextChange}
                onSaveEdit={onSaveEdit}
                onCancelEdit={onCancelEdit}
              />
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  // Paneles de otros tipos
  const items = PANEL_DATA[selected as Exclude<CardKey, "tareas">] ?? [];
  return (
    <View style={vStyles.panel}>
      <View style={vStyles.panelHeader}>
        <Text style={tStyles.panelTitle}>{card.icon} {card.label}</Text>
        <View style={[vStyles.panelBadge, { backgroundColor: card.color + "33", borderColor: card.color + "55" }]}>
          <Text style={[tStyles.panelBadgeTxt, { color: card.color }]}>{card.value} total</Text>
        </View>
      </View>
      <ScrollView style={vStyles.panelScroll} showsVerticalScrollIndicator={false}>
        {items.map((item, i) => (
          <View key={i} style={vStyles.panelItem}>
            <View style={[vStyles.panelItemIcon, { backgroundColor: item.color + "22" }]}>
              <Text style={{ fontSize: 16 }}>{item.icon}</Text>
            </View>
            <View style={vStyles.panelItemBody}>
              <Text style={tStyles.panelItemName}>{item.name}</Text>
              <Text style={tStyles.panelItemDetail}>{item.detail}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={C.border} />
          </View>
        ))}
        <TouchableOpacity style={[vStyles.panelSeeAll, { borderColor: card.color + "44" }]}>
          <Text style={[tStyles.panelSeeAll, { color: card.color }]}>Ver todos →</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// ─── Home ─────────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const [selected, setSelected] = useState<CardKey>("tareas");

  // Tareas
  const [newTodoText, setNewTodoText] = useState("");
  const [editingId, setEditingId]     = useState<Id<"todos"> | null>(null);
  const [editText, setEditText]       = useState("");

  // Bottom sheet +
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetAnim   = useRef(new Animated.Value(SHEET_H)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  // Convex
  const todos      = useQuery(api.todos.getTodos);
  const addTodo    = useMutation(api.todos.addTodo);
  const toggleTodo = useMutation(api.todos.toggleTodo);
  const deleteTodo = useMutation(api.todos.deleteTodo);
  const updateTodo = useMutation(api.todos.updateTodo);

  async function handleAddTodo() {
    const text = newTodoText.trim();
    if (!text) return;
    try { await addTodo({ text }); setNewTodoText(""); }
    catch { Alert.alert("Error", "No se pudo agregar la tarea"); }
  }

  async function handleToggle(id: Id<"todos">) {
    try { await toggleTodo({ id }); }
    catch { Alert.alert("Error", "No se pudo actualizar"); }
  }

  function handleDelete(id: Id<"todos">) {
    Alert.alert("Eliminar", "¿Estás seguro?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => deleteTodo({ id }) },
    ]);
  }

  function handleEdit(todo: Todo) { setEditText(todo.text); setEditingId(todo._id); }

  async function handleSaveEdit() {
    if (!editingId) return;
    try { await updateTodo({ id: editingId, text: editText.trim() }); setEditingId(null); setEditText(""); }
    catch { Alert.alert("Error", "No se pudo actualizar"); }
  }

  function handleCancelEdit() { setEditingId(null); setEditText(""); }

  function openSheet() {
    setSheetOpen(true);
    Animated.parallel([
      Animated.spring(sheetAnim,   { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }),
      Animated.timing(overlayAnim, { toValue: 1, useNativeDriver: true, duration: 200 }),
    ]).start();
  }

  function closeSheet() {
    Animated.parallel([
      Animated.spring(sheetAnim,   { toValue: SHEET_H, useNativeDriver: true, tension: 65, friction: 11 }),
      Animated.timing(overlayAnim, { toValue: 0,        useNativeDriver: true, duration: 180 }),
    ]).start(() => setSheetOpen(false));
  }

  return (
    <View style={vStyles.root}>

      {/* Parte superior scrolleable */}
      <ScrollView
        style={vStyles.scroll}
        contentContainerStyle={vStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Saludo */}
        <View style={vStyles.greeting}>
          <Text style={tStyles.greetingTitle}>Buen día 🌱</Text>
          <Text style={tStyles.greetingSub}>Tu cultivo te espera</Text>
        </View>

        {/* Cards selector — grid 3 columnas */}
        <Text style={tStyles.sectionTitle}>Resumen</Text>
        <View style={vStyles.cardsGrid}>
          {CARDS.map((card) => {
            const isActive = selected === card.key;
            return (
              <TouchableOpacity
                key={card.key}
                style={[
                  vStyles.selectorCard,
                  { borderColor: isActive ? card.color : C.border },
                  isActive && { backgroundColor: card.bg },
                ]}
                onPress={() => setSelected(card.key)}
                activeOpacity={0.75}
              >
                <Text style={tStyles.selectorIcon}>{card.icon}</Text>
                <Text style={[tStyles.selectorValue, { color: isActive ? card.color : C.text }]}>
                  {card.value}
                </Text>
                <Text style={[tStyles.selectorLabel, { color: isActive ? card.color : C.subtext }]}>
                  {card.label}
                </Text>
                {isActive && (
                  <View style={[vStyles.selectorDot, { backgroundColor: card.color }]} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Panel dinámico */}
        <DynamicPanel
          selected={selected}
          todos={todos}
          newTodoText={newTodoText}
          onNewTodoTextChange={setNewTodoText}
          onAddTodo={handleAddTodo}
          editingId={editingId}
          editText={editText}
          onEditTextChange={setEditText}
          onToggle={handleToggle}
          onDelete={handleDelete}
          onEdit={handleEdit}
          onSaveEdit={handleSaveEdit}
          onCancelEdit={handleCancelEdit}
        />

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Botón + flotante */}
      <TouchableOpacity style={vStyles.fab} onPress={openSheet} activeOpacity={0.85}>
        <Text style={tStyles.fabIcon}>+</Text>
      </TouchableOpacity>

      {/* Overlay + Bottom sheet */}
      {sheetOpen && (
        <>
          <Animated.View style={[vStyles.overlay, { opacity: overlayAnim }]} pointerEvents="auto">
            <TouchableOpacity style={{ flex: 1 }} onPress={closeSheet} />
          </Animated.View>
          <Animated.View style={[vStyles.sheet, { transform: [{ translateY: sheetAnim }] }]}>
            <View style={vStyles.sheetHandle} />
            <Text style={tStyles.sheetTitle}>¿Qué querés agregar?</Text>
            {ADD_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.label}
                style={vStyles.addOption}
                onPress={closeSheet}
                activeOpacity={0.75}
              >
                <View style={[vStyles.addIconWrap, { backgroundColor: opt.color + "22", borderColor: opt.color + "55" }]}>
                  <Text style={{ fontSize: 20 }}>{opt.icon}</Text>
                </View>
                <View style={vStyles.addBody}>
                  <Text style={tStyles.addLabel}>{opt.label}</Text>
                  <Text style={tStyles.addSub}>{opt.subtitle}</Text>
                </View>
                <Text style={[tStyles.addArrow, { color: opt.color }]}>→</Text>
              </TouchableOpacity>
            ))}
          </Animated.View>
        </>
      )}
    </View>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const vStyles = StyleSheet.create<Record<string, ViewStyle>>({
  root:          { flex: 1, backgroundColor: C.bg },
  scroll:        { flex: 1 },
  scrollContent: { paddingTop: 16, paddingBottom: 16 },
  greeting:      { marginBottom: 20, paddingHorizontal: 18 },

  // Cards grid 3 columnas
  cardsGrid:     { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20, paddingHorizontal: 18 },
  selectorCard:  {
    width: "30.5%", backgroundColor: C.card, borderRadius: 16,
    padding: 12, alignItems: "center", gap: 4,
    borderWidth: 1.5, position: "relative",
  },
  selectorDot:   {
    position: "absolute", bottom: 6,
    width: 5, height: 5, borderRadius: 3,
  },

  // Panel
  panel:         { marginHorizontal: 18, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 14, minHeight: 280 },
  panelHeader:   { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  panelBadge:    { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  panelScroll:   { maxHeight: 240 },
  panelEmptyWrap:{ alignItems: "center", paddingVertical: 24, gap: 8 },

  // Tareas
  todoInputRow:  { flexDirection: "row", gap: 8, marginBottom: 10, alignItems: "center" },
  todoInput:     { flex: 1, backgroundColor: C.cardAlt, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: C.border, color: C.text, fontSize: 14 } as ViewStyle,
  todoAddBtn:    { width: 40, height: 40, borderRadius: 11, backgroundColor: C.green, alignItems: "center", justifyContent: "center" },
  todoItem:      { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border + "44" },
  checkbox:      { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: "center", justifyContent: "center", marginTop: 1 },
  checkboxFill:  { width: 18, height: 18, borderRadius: 4, backgroundColor: C.green, alignItems: "center", justifyContent: "center" },
  todoContent:   { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  todoActions:   { flexDirection: "row", gap: 5 },
  actionBtn:     { width: 26, height: 26, borderRadius: 7, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  editContainer: { flex: 1, gap: 8 },
  editInput:     { backgroundColor: C.cardAlt, borderRadius: 10, padding: 9, borderWidth: 1, borderColor: C.green + "55", color: C.text, fontSize: 13 } as ViewStyle,
  editButtons:   { flexDirection: "row", gap: 8 },
  editBtn:       { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },

  // Panel items (no-tareas)
  panelItem:     { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.border + "44" },
  panelItemIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  panelItemBody: { flex: 1 },
  panelSeeAll:   { marginTop: 12, borderWidth: 1, borderRadius: 12, paddingVertical: 10, alignItems: "center" },

  // FAB
  fab: {
    position: "absolute", bottom: 28, right: 22,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: C.green, alignItems: "center", justifyContent: "center",
    shadowColor: C.green, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 12, elevation: 10,
  },

  // Overlay + sheet
  overlay:     { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.overlay },
  sheet:       {
    position: "absolute", left: 0, right: 0, bottom: 0,
    height: SHEET_H, backgroundColor: "#131f33",
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24,
    shadowColor: "#000", shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 20,
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, alignSelf: "center", marginBottom: 16 },
  addOption:   { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12 },
  addIconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  addBody:     { flex: 1 },
});

const tStyles = StyleSheet.create<Record<string, TextStyle>>({
  greetingTitle: { fontSize: 24, fontWeight: "800", color: C.text, marginBottom: 2 },
  greetingSub:   { fontSize: 13, color: C.subtext },
  sectionTitle:  { fontSize: 12, fontWeight: "700", color: C.subtext, letterSpacing: 0.8, marginBottom: 10, textTransform: "uppercase", paddingHorizontal: 18 },

  // Selector cards
  selectorIcon:  { fontSize: 20, marginBottom: 2 },
  selectorValue: { fontSize: 18, fontWeight: "800" },
  selectorLabel: { fontSize: 10, fontWeight: "600", textAlign: "center" },

  // Panel
  panelTitle:     { fontSize: 15, fontWeight: "700", color: C.text },
  panelBadgeTxt:  { fontSize: 11, fontWeight: "600" },
  panelEmpty:     { fontSize: 13, color: C.subtext, textAlign: "center" },
  panelEmptyIcon: { fontSize: 26 },

  // Tareas
  todoText:     { flex: 1, fontSize: 13, color: C.text, lineHeight: 19 },
  todoTextDone: { textDecorationLine: "line-through", color: C.subtext, opacity: 0.55 },
  editBtnTxt:   { fontSize: 12, fontWeight: "600" },

  // Panel items
  panelItemName:   { fontSize: 13, fontWeight: "600", color: C.text, marginBottom: 2 },
  panelItemDetail: { fontSize: 11, color: C.subtext },
  panelSeeAll:     { fontSize: 13, fontWeight: "600" },

  // FAB + sheet
  fabIcon:    { fontSize: 26, color: "#fff", fontWeight: "300", lineHeight: 30 },
  sheetTitle: { fontSize: 16, fontWeight: "700", color: C.text, marginBottom: 8 },
  addLabel:   { fontSize: 15, fontWeight: "700", color: C.text, marginBottom: 2 },
  addSub:     { fontSize: 12, color: C.subtext },
  addArrow:   { fontSize: 18, fontWeight: "600" },
});