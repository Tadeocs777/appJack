/**
 * family.tsx — Árbol genealógico de plantas
 *
 * INSTALACIÓN necesaria:
 *   npx expo install expo-screen-orientation
 */

import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  useWindowDimensions,
  ScrollView,
  ViewStyle,
  TextStyle,
} from "react-native";
import Svg, { Path, Rect, Text as SvgText, G, Circle } from "react-native-svg";
import {
  hierarchy,
  tree,
  HierarchyPointNode,
  HierarchyPointLink,
} from "d3-hierarchy";
import { ReactNativeZoomableView } from "@openspacelabs/react-native-zoomable-view";
import * as ScreenOrientation from "expo-screen-orientation";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type PlantType  = "mother" | "clone";
type PlantStage = "seedling" | "veg" | "flower" | "harvest";

type PlantNode = {
  id: string;
  name: string;
  type: PlantType;
  strain?: string;
  weeksSinceClone?: number;
  stage?: PlantStage;
  notes?: string;
  children?: PlantNode[];
};

// ─── Datos de ejemplo ─────────────────────────────────────────────────────────

const TREE_DATA: PlantNode = {
  id: "1",
  name: "OG Kush",
  type: "mother",
  strain: "OG Kush",
  stage: "veg",
  notes: "Planta madre principal. Excelente producción de esquejes.",
  children: [
    {
      id: "2",
      name: "Clone A",
      type: "clone",
      strain: "OG Kush",
      weeksSinceClone: 6,
      stage: "flower",
      children: [
        { id: "4", name: "Clone A1", type: "clone", strain: "OG Kush", weeksSinceClone: 3, stage: "veg" },
        {
          id: "5",
          name: "Clone A2",
          type: "clone",
          strain: "OG Kush",
          weeksSinceClone: 4,
          stage: "flower",
          children: [
            { id: "7", name: "Clone A2-1", type: "clone", strain: "OG Kush", weeksSinceClone: 1, stage: "seedling" },
          ],
        },
      ],
    },
    {
      id: "3",
      name: "Clone B",
      type: "clone",
      strain: "OG Kush",
      weeksSinceClone: 8,
      stage: "harvest",
      notes: "Lista para cosechar esta semana.",
      children: [
        { id: "6", name: "Clone B1", type: "clone", strain: "OG Kush", weeksSinceClone: 2, stage: "veg" },
      ],
    },
  ],
};

// ─── Constantes ───────────────────────────────────────────────────────────────

const NODE_W    = 155;
const NODE_H    = 68;
const H_GAP     = 230;
const V_GAP     = 90;
const PADDING   = 60;
const PANEL_H   = 280;
const SIDEBAR_W = 300;

const STAGE_LABELS: Record<PlantStage, string> = {
  seedling: "🌱 Plantín",
  veg:      "🌿 Vegetativo",
  flower:   "🌸 Floración",
  harvest:  "🌾 Cosecha",
};

const STAGE_COLORS: Record<PlantStage, string> = {
  seedling: "#65a30d",
  veg:      "#16a34a",
  flower:   "#9333ea",
  harvest:  "#d97706",
};

// Paleta de colores — objeto plano, nunca se pasa a StyleSheet directamente
const C = {
  mother:       "#16a34a",
  motherBorder: "#22c55e",
  clone:        "#7c3aed",
  cloneBorder:  "#a855f7",
  selected:     "#f59e0b",
  ancestor:     "#f59e0b",
  link:         "#334155",
  bg:           "#0f172a",
  cardBg:       "#1e293b",
  panelBg:      "#131f33",
  statBg:       "#0d1b2e",
  text:         "#f1f5f9",
  subtext:      "#94a3b8",
  border:       "#334155",
} as const;

// ─── StyleSheet tipados — NUNCA mezclar ViewStyle y TextStyle en el mismo objeto ──

// Estilos de Views
const vStyles = StyleSheet.create<Record<string, ViewStyle>>({
  safe:        { flex: 1, backgroundColor: C.bg },
  header:      { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, paddingTop: 2, paddingBottom: 2 },
  headerLeft:  { flex: 1 },
  chips:       { flexDirection: "row", gap: 6, marginTop: 4 },
  chip:        { backgroundColor: C.statBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, overflow: "hidden" },
  resetBtn:    { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1, borderColor: C.border },
  legend:      { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, paddingBottom: 2, gap: 12, flexWrap: "wrap" },
  legendRow:   { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot:   { width: 9, height: 9, borderRadius: 5 },
  body:        { flex: 1 },
  bodyRow:     { flexDirection: "row" },
  treeWrap:    { flex: 1 },
  sidebar:     { width: SIDEBAR_W, backgroundColor: C.panelBg, borderLeftWidth: 1, borderLeftColor: C.border },
  bottomSheet: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    height: PANEL_H, backgroundColor: C.panelBg,
    borderTopLeftRadius: 22, borderTopRightRadius: 22,
    shadowColor: "#000", shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.45, shadowRadius: 14, elevation: 18,
    overflow: "hidden",
  },
  // Panel
  accentBar:   { height: 4, width: "100%" },
  scroll:      { flex: 1, paddingHorizontal: 16 },
  panelHeader: { flexDirection: "row", alignItems: "flex-start", paddingTop: 14, paddingBottom: 8 },
  panelLeft:   { flex: 1 },
  closeBtn:    { width: 30, height: 30, borderRadius: 15, backgroundColor: C.border, alignItems: "center", justifyContent: "center", marginLeft: 8 },
  stageBadge:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7, marginBottom: 12 },
  statsRow:    { flexDirection: "row", gap: 8, marginBottom: 12 },
  statCard:    { flex: 1, backgroundColor: C.statBg, borderRadius: 12, paddingVertical: 10, alignItems: "center" },
  infoBox:     { backgroundColor: C.statBg, borderRadius: 12, padding: 12, marginBottom: 10 },
  actionBtn:   { borderWidth: 1, borderColor: C.selected, borderRadius: 12, paddingVertical: 11, alignItems: "center", marginBottom: 8 },
  actionBtnOn: { backgroundColor: "rgba(245,158,11,0.12)" },
  spacer:      { height: 16 },
});

// Estilos de Texts — separados completamente
const tStyles = StyleSheet.create<Record<string, TextStyle>>({
  title:         { fontSize: 19, fontWeight: "700", color: C.text, marginBottom: 4 },
  chipTxt:       { fontSize: 11, color: C.subtext },
  resetTxt:      { fontSize: 12, color: C.subtext },
  legendTxt:     { fontSize: 11, color: C.subtext },
  orientHint:    { fontSize: 11, color: C.border },
  panelName:     { fontSize: 18, fontWeight: "700", color: C.text },
  panelStrain:   { fontSize: 12, fontWeight: "600", marginTop: 2 },
  closeBtnTxt:   { color: C.subtext, fontSize: 13, fontWeight: "600" },
  stageTxt:      { fontSize: 13, fontWeight: "600" },
  weeksTxt:      { fontSize: 12, color: C.subtext },
  statValue:     { fontSize: 18, fontWeight: "700", color: C.text },
  statLabel:     { fontSize: 10, color: C.subtext, marginTop: 2, textAlign: "center" },
  infoLabel:     { fontSize: 9, color: C.subtext, fontWeight: "700", letterSpacing: 0.8, marginBottom: 5 },
  infoTxt:       { fontSize: 13, color: C.text, lineHeight: 20 },
  actionBtnTxt:  { fontSize: 13, color: C.selected, fontWeight: "600" },
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildCurve(link: HierarchyPointLink<PlantNode>, oX: number, oY: number): string {
  const sx = link.source.y + oX + NODE_W;
  const sy = link.source.x + oY + NODE_H / 2;
  const tx = link.target.y + oX;
  const ty = link.target.x + oY + NODE_H / 2;
  const mx = (sx + tx) / 2;
  return `M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}`;
}

function getAncestorIds(node: HierarchyPointNode<PlantNode>): Set<string> {
  const ids = new Set<string>();
  let cur = node.parent;
  while (cur) { ids.add(cur.data.id); cur = cur.parent; }
  return ids;
}

function countDescendants(node: HierarchyPointNode<PlantNode>): number {
  return node.descendants().length - 1;
}

function buildLineage(node: HierarchyPointNode<PlantNode>): string {
  const path: string[] = [];
  let cur: HierarchyPointNode<PlantNode> | null = node;
  while (cur) { path.unshift(cur.data.name); cur = cur.parent; }
return path.join("\n→  ");
}

// ─── StatCard ─────────────────────────────────────────────────────────────────

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={vStyles.statCard}>
      <Text style={tStyles.statValue}>{value}</Text>
      <Text style={tStyles.statLabel}>{label}</Text>
    </View>
  );
}

// ─── DetailPanel ──────────────────────────────────────────────────────────────

interface DetailPanelProps {
  node: HierarchyPointNode<PlantNode>;
  onClose: () => void;
  onToggleAncestors: () => void;
  showAncestors: boolean;
}

function DetailPanel({ node, onClose, onToggleAncestors, showAncestors }: DetailPanelProps) {
  const isMother    = node.data.type === "mother";
  const accent      = isMother ? C.mother : C.clone;
  const stageColor  = node.data.stage ? STAGE_COLORS[node.data.stage] : accent;
  const descendants = countDescendants(node);
  const lineage     = buildLineage(node);

  return (
    <>
      <View style={[vStyles.accentBar, { backgroundColor: accent }]} />

      <ScrollView style={vStyles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={vStyles.panelHeader}>
          <View style={vStyles.panelLeft}>
            <Text style={tStyles.panelName}>{node.data.name}</Text>
            <Text style={[tStyles.panelStrain, { color: accent }]}>
              {isMother ? "🌱 MADRE" : "🌿 CLON"}
              {node.data.strain ? `  ·  ${node.data.strain}` : ""}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={vStyles.closeBtn}>
            <Text style={tStyles.closeBtnTxt}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Stage badge */}
        {node.data.stage && (
          <View style={[vStyles.stageBadge, { borderColor: stageColor }]}>
            <Text style={[tStyles.stageTxt, { color: stageColor }]}>
              {STAGE_LABELS[node.data.stage]}
            </Text>
            {node.data.weeksSinceClone !== undefined && (
              <Text style={tStyles.weeksTxt}>
                {node.data.weeksSinceClone} semana{node.data.weeksSinceClone !== 1 ? "s" : ""}
              </Text>
            )}
          </View>
        )}

        {/* Stats */}
        <View style={vStyles.statsRow}>
          <StatCard label="Generación"    value={node.depth === 0 ? "Origen" : node.depth} />
          <StatCard label="Hijos dir."    value={node.children?.length ?? 0} />
          <StatCard label="Descendientes" value={descendants} />
        </View>

        {/* Ascendencia */}
        <View style={vStyles.infoBox}>
          <Text style={tStyles.infoLabel}>ASCENDENCIA</Text>
          <Text style={tStyles.infoTxt}>{lineage}</Text>
        </View>

        {/* Notas */}
        {node.data.notes && (
          <View style={vStyles.infoBox}>
            <Text style={tStyles.infoLabel}>📝 NOTAS</Text>
            <Text style={tStyles.infoTxt}>{node.data.notes}</Text>
          </View>
        )}

        {/* Botón rama ancestral */}
        {node.depth > 0 && (
          <TouchableOpacity
            style={[vStyles.actionBtn, showAncestors && vStyles.actionBtnOn]}
            onPress={onToggleAncestors}
          >
            <Text style={tStyles.actionBtnTxt}>
              {showAncestors ? "✕  Ocultar rama" : "🔗  Resaltar rama ancestral"}
            </Text>
          </TouchableOpacity>
        )}

        <View style={vStyles.spacer} />
      </ScrollView>
    </>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function Family() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [selectedId, setSelectedId]       = useState<string | null>(null);
  const [showAncestors, setShowAncestors] = useState(false);
  const panelAnim = useRef(new Animated.Value(PANEL_H)).current;
  const zoomRef   = useRef<ReactNativeZoomableView>(null);

  // Desbloquear rotación
  useEffect(() => {
    ScreenOrientation.unlockAsync();
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    };
  }, []);

  // Animar bottom sheet
  useEffect(() => {
    Animated.spring(panelAnim, {
      toValue: selectedId ? 0 : PANEL_H,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  }, [selectedId]);

  // Layout d3
  const { nodes, links, svgWidth, svgHeight, offsetX, offsetY, treeStats } = useMemo(() => {
    const layout = tree<PlantNode>()
      .nodeSize([V_GAP + NODE_H, H_GAP])
      .separation((a, b) => (a.parent === b.parent ? 1 : 1.2));

    const root     = layout(hierarchy(TREE_DATA));
    const allNodes = root.descendants() as HierarchyPointNode<PlantNode>[];
    const allLinks = root.links()       as HierarchyPointLink<PlantNode>[];

    const xs = allNodes.map((n) => n.x);
    const ys = allNodes.map((n) => n.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);

    return {
      nodes:    allNodes,
      links:    allLinks,
      svgWidth:  maxY - minY + NODE_W + PADDING * 2,
      svgHeight: maxX - minX + NODE_H + PADDING * 2 + NODE_H,
      offsetX:  -minY + PADDING,
      offsetY:  -minX + PADDING + NODE_H,
      treeStats: {
        mothers: allNodes.filter((n) => n.data.type === "mother").length,
        clones:  allNodes.filter((n) => n.data.type === "clone").length,
        maxGen:  Math.max(...allNodes.map((n) => n.depth)),
      },
    };
  }, []);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.data.id === selectedId) ?? null,
    [selectedId, nodes]
  );

  const ancestorIds = useMemo(
    () => showAncestors && selectedNode ? getAncestorIds(selectedNode) : new Set<string>(),
    [showAncestors, selectedNode]
  );

  const treeAreaW   = isLandscape && selectedNode ? width - SIDEBAR_W : width;
  const initialZoom = Math.min(0.9, (treeAreaW - 20) / svgWidth);

  function handleSelect(id: string) {
    if (id === selectedId) { setSelectedId(null); setShowAncestors(false); }
    else                   { setSelectedId(id);   setShowAncestors(true); }
  }

  function handleClose() { setSelectedId(null); setShowAncestors(false); }

  return (
    <SafeAreaView style={vStyles.safe}>

      {/* Header */}
      <View style={vStyles.header}>
        <View style={vStyles.headerLeft}>
          <Text style={tStyles.title}>🌿 Árbol Genealógico</Text>
          <View style={vStyles.chips}>
            <View style={vStyles.chip}>
              <Text style={tStyles.chipTxt}>🌱 {treeStats.mothers} madre{treeStats.mothers !== 1 ? "s" : ""}</Text>
            </View>
            <View style={vStyles.chip}>
              <Text style={tStyles.chipTxt}>🌿 {treeStats.clones} clones</Text>
            </View>
            <View style={vStyles.chip}>
              <Text style={tStyles.chipTxt}>⬇ {treeStats.maxGen} gen.</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity
          style={vStyles.resetBtn}
          onPress={() => zoomRef.current?.zoomTo(initialZoom)}
        >
          <Text style={tStyles.resetTxt}>⊙ Reset</Text>
        </TouchableOpacity>
      </View>

      {/* Leyenda */}
 {!isLandscape && (
  <View style={vStyles.legend}>
    {([
      { color: C.mother,   label: "Madre" },
      { color: C.clone,    label: "Clon" },
      { color: C.selected, label: "Seleccionado" },
    ] as const).map(({ color, label }) => (
      <View key={label} style={vStyles.legendRow}>
        <View style={[vStyles.legendDot, { backgroundColor: color }]} />
        <Text style={tStyles.legendTxt}>{label}</Text>
      </View>
    ))}
    <Text style={tStyles.orientHint}>
      {isLandscape ? "↔ Horizontal" : "↕ Vertical"}
    </Text>
  </View>
)}

      {/* Body */}
      <View style={[vStyles.body, isLandscape ? vStyles.bodyRow : undefined]}>

        {/* Árbol */}
        <View style={vStyles.treeWrap}>
          <ReactNativeZoomableView
            ref={zoomRef}
            maxZoom={3}
            minZoom={0.2}
            zoomStep={0.25}
            initialZoom={initialZoom}
            bindToBorders={false}
            contentWidth={svgWidth}
            contentHeight={svgHeight}
          >
            <Svg width={svgWidth} height={svgHeight}>

              {/* Conexiones */}
              {links.map((link, i) => {
                const sId = link.source.data.id;
                const tId = link.target.data.id;
                const isAncLink = !!(showAncestors && selectedId &&
                  (ancestorIds.has(sId) || ancestorIds.has(tId)) &&
                  (ancestorIds.has(tId) || tId === selectedId));
                const isDirect = !!(selectedId && (sId === selectedId || tId === selectedId));
                return (
                  <Path
                    key={`l${i}`}
                    d={buildCurve(link, offsetX, offsetY)}
                    stroke={isAncLink ? C.ancestor : isDirect ? C.selected : C.link}
                    strokeWidth={isAncLink || isDirect ? 2.5 : 1.5}
                    fill="none"
                    strokeLinecap="round"
                    opacity={selectedId && !isAncLink && !isDirect ? 0.25 : 1}
                  />
                );
              })}

              {/* Nodos */}
              {nodes.map((node) => {
                const x          = node.y + offsetX;
                const y          = node.x + offsetY;
                const isMother   = node.data.type === "mother";
                const isSelected = node.data.id === selectedId;
                const isAnc      = ancestorIds.has(node.data.id);
                const accent     = isMother ? C.mother : C.clone;
                const border     = isSelected ? C.selected : isAnc ? C.ancestor : isMother ? C.motherBorder : C.cloneBorder;
                const stageCol   = node.data.stage ? STAGE_COLORS[node.data.stage] : accent;

                return (
                  <G
                    key={node.data.id}
                    onPress={() => handleSelect(node.data.id)}
                    opacity={selectedId && !isSelected && !isAnc ? 0.45 : 1}
                  >
                    <Rect x={x+3} y={y+4} rx={14} ry={14} width={NODE_W} height={NODE_H} fill="rgba(0,0,0,0.35)" />
                    <Rect x={x} y={y} rx={14} ry={14} width={NODE_W} height={NODE_H}
                      fill={C.cardBg} stroke={border} strokeWidth={isSelected || isAnc ? 2.5 : 1.5} />
                    <Rect x={x}   y={y} rx={14} ry={14} width={7} height={NODE_H} fill={accent} />
                    <Rect x={x+7} y={y}               width={6} height={NODE_H} fill={C.cardBg} />
                    <SvgText x={x+20} y={y+19} fontSize={8}  fill={accent}   fontWeight="700" textAnchor="start">
                      {isMother ? "🌱 MADRE" : "🌿 CLON"}
                    </SvgText>
                    <SvgText x={x+20} y={y+38} fontSize={13} fill={C.text}   fontWeight="600" textAnchor="start">
                      {node.data.name}
                    </SvgText>
                    {node.data.stage && (
                      <SvgText x={x+20} y={y+54} fontSize={9} fill={stageCol} textAnchor="start">
                        {STAGE_LABELS[node.data.stage]}
                        {node.data.weeksSinceClone !== undefined ? `  ·  ${node.data.weeksSinceClone}sem` : ""}
                      </SvgText>
                    )}
                    {isSelected && <Circle cx={x+NODE_W-13} cy={y+13} r={7} fill={C.selected} />}
                    {isAnc && !isSelected && <Circle cx={x+NODE_W-13} cy={y+13} r={5} fill={C.ancestor} opacity={0.8} />}
                  </G>
                );
              })}
            </Svg>
          </ReactNativeZoomableView>
        </View>

        {/* Landscape: sidebar */}
        {isLandscape && selectedNode && (
          <View style={vStyles.sidebar}>
            <DetailPanel
              node={selectedNode}
              onClose={handleClose}
              onToggleAncestors={() => setShowAncestors((v) => !v)}
              showAncestors={showAncestors}
            />
          </View>
        )}
      </View>

      {/* Portrait: bottom sheet animado */}
      {!isLandscape && (
        <Animated.View style={[vStyles.bottomSheet, { transform: [{ translateY: panelAnim }] }]}>
          {selectedNode && (
            <DetailPanel
              node={selectedNode}
              onClose={handleClose}
              onToggleAncestors={() => setShowAncestors((v) => !v)}
              showAncestors={showAncestors}
            />
          )}
        </Animated.View>
      )}

    </SafeAreaView>
  );
}