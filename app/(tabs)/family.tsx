/**
 * family.tsx — Árbol genealógico de plantas
 *
 * BUGS CORREGIDOS:
 *  1. data malformado (doble llave + package.json pegado adentro)
 *  2. tipo `type` era `string` → ahora union literal "mother" | "clone"
 *  3. offsets inconsistentes entre nodos y líneas → las líneas no conectaban
 *  4. líneas apuntaban a la esquina del rect → ahora apuntan al centro
 *  5. SVG con dimensiones fijas → ahora se calculan desde el bounding box real
 *  6. Sin View wrapper → ReactNativeZoomableView como root rompía el layout
 *
 * MEJORAS AGREGADAS:
 *  - NODE_W / NODE_H como constantes únicas usadas en nodos Y líneas
 *  - PADDING alrededor del árbol para que no quede pegado al borde
 *  - Nodos tocables con onPress → selección visual
 *  - Badge de tipo (🌱 Madre / 🌿 Clon)
 *  - Subtítulo con profundidad del nodo
 *  - Header de pantalla
 *  - SafeAreaView
 *  - useMemo para no recalcular el layout en cada render
 */

import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from "react-native";
import Svg, { Path, Rect, Text as SvgText, G, Circle } from "react-native-svg";
import { hierarchy, tree, HierarchyPointNode, HierarchyPointLink } from "d3-hierarchy";
import { ReactNativeZoomableView } from "@openspacelabs/react-native-zoomable-view";

// ─── Tipos ────────────────────────────────────────────────────────────────────

// FIX #2: tipo estricto en vez de `string`
type PlantType = "mother" | "clone";

type PlantNode = {
  id: string;
  name: string;
  type: PlantType;
  strain?: string;
  children?: PlantNode[];
};

// ─── Datos de ejemplo ─────────────────────────────────────────────────────────

// FIX #1: data limpio, sin doble llave ni package.json adentro
const data: PlantNode = {
  id: "1",
  name: "OG Kush",
  type: "mother",
  strain: "OG Kush",
  children: [
    {
      id: "2",
      name: "Clone A",
      type: "clone",
      children: [
        {
          id: "4",
          name: "Clone A1",
          type: "clone",
        },
        {
          id: "5",
          name: "Clone A2",
          type: "clone",
          children: [
            {
              id: "7",
              name: "Clone A2-1",
              type: "clone",
            },
          ],
        },
      ],
    },
    {
      id: "3",
      name: "Clone B",
      type: "clone",
      children: [
        {
          id: "6",
          name: "Clone B1",
          type: "clone",
        },
      ],
    },
  ],
};

// ─── Constantes de layout ─────────────────────────────────────────────────────

// FIX #3 y #4: una sola fuente de verdad para el tamaño de los nodos.
// Antes había valores distintos en `curve()` y en el render de nodos.
const NODE_W = 150;
const NODE_H = 64;
const H_GAP = 220; // espacio horizontal entre niveles
const V_GAP = 100; // espacio vertical entre nodos hermanos
const PADDING = 60; // margen alrededor del árbol completo

const COLORS = {
  mother: "#16a34a",       // verde
  motherBorder: "#22c55e",
  clone: "#7c3aed",        // violeta
  cloneBorder: "#a855f7",
  selected: "#f59e0b",     // ámbar al seleccionar
  link: "#334155",
  bg: "#0f172a",
  cardBg: "#1e293b",
  text: "#f1f5f9",
  subtext: "#94a3b8",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Genera la path de una curva Bézier cúbica horizontal
 * desde el CENTRO-DERECHA del nodo fuente
 * hasta el CENTRO-IZQUIERDA del nodo destino.
 *
 * FIX #3: usa los mismos offsets que el render de nodos
 * FIX #4: conecta al centro del lado del rect, no a la esquina
 */
function buildCurve(
  link: HierarchyPointLink<PlantNode>,
  offsetX: number,
  offsetY: number
): string {
  // nodo fuente: salimos del centro-derecha
  const sx = link.source.y + offsetX + NODE_W;
  const sy = link.source.x + offsetY + NODE_H / 2;

  // nodo destino: llegamos al centro-izquierda
  const tx = link.target.y + offsetX;
  const ty = link.target.x + offsetY + NODE_H / 2;

  const mx = (sx + tx) / 2;

  return `M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}`;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function Family() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // FIX #5 + useMemo: calculamos layout y dimensiones reales del SVG
  const { nodes, links, svgWidth, svgHeight, offsetX, offsetY } = useMemo(() => {
    const layout = tree<PlantNode>()
      .nodeSize([V_GAP + NODE_H, H_GAP]) // [vertical, horizontal] en d3-tree
      .separation((a, b) => (a.parent === b.parent ? 1 : 1.2));

    const root = layout(hierarchy(data));

    const allNodes = root.descendants() as HierarchyPointNode<PlantNode>[];
    const allLinks = root.links() as HierarchyPointLink<PlantNode>[];

    // bounding box real del árbol
    const xs = allNodes.map((n) => n.x); // x de d3 = posición vertical en pantalla
    const ys = allNodes.map((n) => n.y); // y de d3 = posición horizontal en pantalla

    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);

    // offset para que todo quede dentro del SVG con padding
    const oX = -minY + PADDING;          // d3.y → pantalla X
    const oY = -minX + PADDING + NODE_H; // d3.x → pantalla Y

    const svgW = maxY - minY + NODE_W + PADDING * 2;
    const svgH = maxX - minX + NODE_H + PADDING * 2 + NODE_H;

    return {
      nodes: allNodes,
      links: allLinks,
      svgWidth: svgW,
      svgHeight: svgH,
      offsetX: oX,
      offsetY: oY,
    };
  }, []);

  return (
    // FIX #6: View con flex:1 afuera del ZoomableView
    <SafeAreaView style={styles.safe}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🌿 Árbol Genealógico</Text>
        <Text style={styles.headerSub}>
          {nodes.length} plantas · toca un nodo para ver detalle
        </Text>
      </View>

      {/* Leyenda */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.mother }]} />
          <Text style={styles.legendText}>Madre</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.clone }]} />
          <Text style={styles.legendText}>Clon</Text>
        </View>
        {selectedId && (
          <TouchableOpacity onPress={() => setSelectedId(null)} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>✕ deseleccionar</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Árbol con zoom/pan */}
      <View style={styles.treeContainer}>
        <ReactNativeZoomableView
          maxZoom={2.5}
          minZoom={0.3}
          zoomStep={0.25}
          initialZoom={0.85}
          bindToBorders={false}
          contentWidth={svgWidth}
          contentHeight={svgHeight}
        >
          <Svg width={svgWidth} height={svgHeight}>

            {/* ── Conexiones ── */}
            {links.map((link, i) => (
              <Path
                key={`link-${i}`}
                d={buildCurve(link, offsetX, offsetY)}
                stroke={
                  selectedId &&
                  (link.source.data.id === selectedId ||
                    link.target.data.id === selectedId)
                    ? COLORS.selected
                    : COLORS.link
                }
                strokeWidth={
                  selectedId &&
                  (link.source.data.id === selectedId ||
                    link.target.data.id === selectedId)
                    ? 3
                    : 1.5
                }
                fill="none"
                strokeLinecap="round"
              />
            ))}

            {/* ── Nodos ── */}
            {nodes.map((node) => {
              // FIX #3: mismo offset que buildCurve
              const x = node.y + offsetX;
              const y = node.x + offsetY;

              const isMother = node.data.type === "mother";
              const isSelected = node.data.id === selectedId;

              const fillColor = isMother ? COLORS.mother : COLORS.clone;
              const borderColor = isSelected
                ? COLORS.selected
                : isMother
                ? COLORS.motherBorder
                : COLORS.cloneBorder;

              return (
                // MEJORA: nodos tocables
                <G
                  key={`node-${node.data.id}`}
                  onPress={() =>
                    setSelectedId(isSelected ? null : node.data.id)
                  }
                >
                  {/* Sombra simulada */}
                  <Rect
                    x={x + 3}
                    y={y + 4}
                    rx={14}
                    ry={14}
                    width={NODE_W}
                    height={NODE_H}
                    fill="rgba(0,0,0,0.4)"
                  />

                  {/* Card de fondo */}
                  <Rect
                    x={x}
                    y={y}
                    rx={14}
                    ry={14}
                    width={NODE_W}
                    height={NODE_H}
                    fill={COLORS.cardBg}
                    stroke={borderColor}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />

                  {/* Barra de color izquierda */}
                  <Rect
                    x={x}
                    y={y}
                    rx={14}
                    ry={14}
                    width={6}
                    height={NODE_H}
                    fill={fillColor}
                  />
                  {/* Rect para tapar el borde derecho del borde izq */}
                  <Rect
                    x={x + 6}
                    y={y}
                    width={6}
                    height={NODE_H}
                    fill={COLORS.cardBg}
                  />

                  {/* Badge tipo */}
                  <SvgText
                    x={x + 22}
                    y={y + 20}
                    fontSize={9}
                    fill={fillColor}
                    fontWeight="700"
                    textAnchor="start"
                  >
                    {isMother ? "🌱 MADRE" : "🌿 CLON"}
                  </SvgText>

                  {/* Nombre */}
                  <SvgText
                    x={x + 22}
                    y={y + 38}
                    fontSize={13}
                    fill={COLORS.text}
                    fontWeight="600"
                    textAnchor="start"
                  >
                    {node.data.name}
                  </SvgText>

                  {/* Profundidad */}
                  <SvgText
                    x={x + 22}
                    y={y + 53}
                    fontSize={9}
                    fill={COLORS.subtext}
                    textAnchor="start"
                  >
                    {node.depth === 0
                      ? "Planta origen"
                      : `Generación ${node.depth}`}
                  </SvgText>

                  {/* Indicador de selección */}
                  {isSelected && (
                    <Circle
                      cx={x + NODE_W - 12}
                      cy={y + 12}
                      r={6}
                      fill={COLORS.selected}
                    />
                  )}
                </G>
              );
            })}
          </Svg>
        </ReactNativeZoomableView>
      </View>

      {/* Panel de detalle cuando hay selección */}
      {selectedId && (() => {
        const sel = nodes.find((n) => n.data.id === selectedId);
        if (!sel) return null;
        return (
          <View style={styles.detailPanel}>
            <Text style={styles.detailName}>{sel.data.name}</Text>
            <Text style={styles.detailInfo}>
              Tipo: {sel.data.type === "mother" ? "Planta madre" : "Clon"} ·{" "}
              Generación: {sel.depth} ·{" "}
              Hijos: {sel.children?.length ?? 0}
            </Text>
          </View>
        );
      })()}

    </SafeAreaView>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.text,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.subtext,
    marginTop: 2,
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.subtext,
  },
  clearBtn: {
    marginLeft: "auto",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.selected,
  },
  clearBtnText: {
    fontSize: 11,
    color: COLORS.selected,
  },
  treeContainer: {
    flex: 1,
  },
  detailPanel: {
    padding: 16,
    backgroundColor: "#1e293b",
    borderTopWidth: 1,
    borderTopColor: "#334155",
  },
  detailName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 4,
  },
  detailInfo: {
    fontSize: 12,
    color: COLORS.subtext,
  },
});