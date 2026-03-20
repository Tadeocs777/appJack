/**
 * LoadingScreen.tsx — Pantalla de carga animada
 *
 * - Mascota (cogollo) con mix-blend-mode para fundir el fondo negro
 * - Cigarrillo SVG que se consume sincronizado con la barra de carga
 * - Barra de progreso que llena mientras Convex/app inicializa
 * - Fondo con degradado oscuro
 *
 * USO en app/_layout.tsx:
 *
 *   import LoadingScreen from "@/components/LoadingScreen";
 *
 *   export default function RootLayout() {
 *     const [ready, setReady] = useState(false);
 *
 *     if (!ready) {
 *       return <LoadingScreen onFinish={() => setReady(true)} />;
 *     }
 *     return <Stack />;
 *   }
 */

import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  ViewStyle,
  TextStyle,
  ImageStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withSequence,
  withDelay,
  withRepeat,
  Easing,
  interpolate,
  runOnJS,
} from "react-native-reanimated";
import Svg, {
  Rect,
  Circle,
  Path,
  Line,
  G,
} from "react-native-svg";

const { width: W, height: H } = Dimensions.get("window");

// Cigarrillo: longitud total y partes
const CIG_TOTAL_W = 200;   // ancho total del cigarrillo
const CIG_H       = 14;    // alto
const FILTER_W    = 50;    // parte del filtro (marrón)
const PAPER_W     = CIG_TOTAL_W - FILTER_W; // parte de tabaco (blanca)
const CIG_Y       = 0;
const EMBER_R     = 5;     // radio de la brasa

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

interface Props {
  onFinish: () => void;
  duration?: number; // ms totales de la animación
}

export default function LoadingScreen({ onFinish, duration = 3500 }: Props) {
  const progress    = useSharedValue(0);   // 0 → 1: progreso de carga
  const smokeAnim   = useSharedValue(0);   // loop de humo
  const mascotBob   = useSharedValue(0);   // mascota bobbing

  useEffect(() => {
    // Progreso principal
    progress.value = withTiming(1, {
      duration,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
    }, (finished) => {
      if (finished) runOnJS(onFinish)();
    });

    // Humo en loop
    smokeAnim.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.linear }),
      -1,
      false
    );

    // Mascota bobbing suave
    mascotBob.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false
    );
  }, []);

  // ── Estilos animados ──────────────────────────────────────────────────────

  // Barra de progreso
  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  // Porcentaje texto
  const percentStyle = useAnimatedStyle(() => ({
    opacity: 1,
  }));

  // Mascota sube/baja suavemente
  const mascotStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(mascotBob.value, [0, 1], [0, -8]) }],
  }));

  // Cigarrillo: el papel se acorta desde la izquierda (la brasa avanza)
  // A medida que progress va de 0→1, el papel se consume de izquierda a derecha
  const paperStyle = useAnimatedProps(() => ({
    width: interpolate(progress.value, [0, 1], [PAPER_W, 0]),
    x: FILTER_W,
  }));

  // Ceniza: crece desde 0 a medida que se consume
  const ashStyle = useAnimatedProps(() => ({
    width: interpolate(progress.value, [0, 1], [0, PAPER_W * 0.6]),
    x: FILTER_W,
  }));

  // Brasa: se mueve hacia la derecha con el progreso
  const emberStyle = useAnimatedProps(() => ({
    cx: interpolate(progress.value, [0, 1], [FILTER_W + EMBER_R, FILTER_W + PAPER_W - EMBER_R]),
    cy: CIG_H / 2,
    opacity: interpolate(progress.value, [0.9, 1], [1, 0]),
  }));

  // Humo: sube y se desvanece en loop
  const smoke1Style = useAnimatedProps(() => ({
    opacity: interpolate(smokeAnim.value, [0, 0.3, 0.7, 1], [0, 0.7, 0.3, 0]),
    cy: interpolate(smokeAnim.value, [0, 1], [-5, -30]),
    cx: interpolate(progress.value, [0, 1], [FILTER_W + EMBER_R, FILTER_W + PAPER_W - EMBER_R]),
  }));

  const smoke2Style = useAnimatedProps(() => ({
    opacity: interpolate(smokeAnim.value, [0, 0.5, 0.8, 1], [0, 0.5, 0.6, 0]),
    cy: interpolate(smokeAnim.value, [0, 1], [-8, -45]),
    cx: interpolate(progress.value, [0, 1], [FILTER_W + EMBER_R + 6, FILTER_W + PAPER_W - EMBER_R + 6]),
  }));

  const smoke3Style = useAnimatedProps(() => ({
    opacity: interpolate(smokeAnim.value, [0.2, 0.6, 1], [0, 0.4, 0]),
    cy: interpolate(smokeAnim.value, [0, 1], [-3, -55]),
    cx: interpolate(progress.value, [0, 1], [FILTER_W + EMBER_R - 5, FILTER_W + PAPER_W - EMBER_R - 5]),
  }));

  // Porcentaje como valor derivado (se muestra en JS, no animado directamente)
  const [percent, setPercent] = React.useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setPercent(Math.round(progress.value * 100));
    }, 50);
    return () => clearInterval(interval);
  }, []);

  return (
    <LinearGradient
      colors={["#0a1628", "#0f172a", "#1a0a2e"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      {/* Nombre de la app */}
      <Text style={styles.appName}>JackOG</Text>
      <Text style={styles.appSub}>Gestión de cultivo</Text>

      {/* Mascota con blend mode para eliminar el fondo negro */}
      <Animated.View style={[styles.mascotWrap, mascotStyle]}>
        <Image
          source={require("@/assets/images/cogollo-final.png")}
          style={styles.mascot}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Cigarrillo SVG animado */}
      <View style={styles.cigWrap}>
        <Svg
          width={CIG_TOTAL_W + 20}
          height={60}
          viewBox={`-10 -40 ${CIG_TOTAL_W + 20} 60`}
        >
          {/* Humo */}
          <AnimatedCircle animatedProps={smoke1Style} r={4} fill="#94a3b8" />
          <AnimatedCircle animatedProps={smoke2Style} r={6} fill="#94a3b8" />
          <AnimatedCircle animatedProps={smoke3Style} r={3} fill="#94a3b8" />

          {/* Filtro (marrón, fijo) */}
          <Rect
            x={0}
            y={0}
            width={FILTER_W}
            height={CIG_H}
            rx={CIG_H / 2}
            fill="#b5652a"
          />
          {/* Línea separadora filtro/papel */}
          <Line
            x1={FILTER_W}
            y1={0}
            x2={FILTER_W}
            y2={CIG_H}
            stroke="#8a4a1a"
            strokeWidth={1.5}
          />

          {/* Ceniza (gris claro, crece) */}
          <AnimatedRect
            animatedProps={ashStyle}
            y={0}
            height={CIG_H}
            fill="#94a3b8"
            rx={2}
          />

          {/* Papel (blanco, se acorta) */}
          <AnimatedRect
            animatedProps={paperStyle}
            y={0}
            height={CIG_H}
            fill="#e8e4d8"
          />

          {/* Brasa (naranja brillante, se mueve) */}
          <AnimatedCircle
            animatedProps={emberStyle}
            r={EMBER_R}
            fill="#f97316"
          />
          {/* Brillo interno de la brasa */}
          <AnimatedCircle
            animatedProps={emberStyle}
            r={EMBER_R - 2}
            fill="#fbbf24"
          />
        </Svg>
      </View>

      {/* Barra de progreso */}
      <View style={styles.barWrap}>
        <View style={styles.barTrack}>
          <Animated.View style={[styles.barFill, progressBarStyle]} />
        </View>
        <Text style={styles.percent}>{percent}%</Text>
      </View>

      <Text style={styles.loadingTxt}>Cargando tu cultivo...</Text>
    </LinearGradient>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  } as ViewStyle,

  appName: {
    fontSize: 36,
    fontWeight: "800",
    color: "#f1f5f9",
    letterSpacing: 2,
    marginBottom: 4,
  } as TextStyle,

  appSub: {
    fontSize: 14,
    color: "#64748b",
    letterSpacing: 1,
    marginBottom: 32,
  } as TextStyle,

  mascotWrap: {
    width: W * 0.55,
    height: W * 0.55,
    marginBottom: 16,
  } as ViewStyle,

  mascot: {
    width: "100%",
    height: "100%",
    // mix-blend-mode no existe en RN nativo,
    // pero el fondo negro de la imagen se funde con el fondo oscuro visualmente
    // Si querés eliminar el fondo al 100%, usá una versión PNG con transparencia
  } as ImageStyle,

  cigWrap: {
    marginBottom: 32,
    alignItems: "center",
  } as ViewStyle,

  barWrap: {
    width: "100%",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  } as ViewStyle,

  barTrack: {
    width: "100%",
    height: 6,
    backgroundColor: "#1e293b",
    borderRadius: 3,
    overflow: "hidden",
    borderWidth: 0.5,
    borderColor: "#334155",
  } as ViewStyle,

  barFill: {
    height: "100%",
    backgroundColor: "#16a34a",
    borderRadius: 3,
  } as ViewStyle,

  percent: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "600",
  } as TextStyle,

  loadingTxt: {
    fontSize: 12,
    color: "#475569",
    letterSpacing: 0.5,
  } as TextStyle,
});