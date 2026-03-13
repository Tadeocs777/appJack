import { View, Text, StyleSheet } from "react-native";

export default function PlantFamily() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Plant Genealogy</Text>
      <Text style={styles.text}>
        Aquí veremos la genealogía completa de las plantas.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111",
    justifyContent: "center",
    alignItems: "center",
  },

  title: {
    fontSize: 26,
    color: "white",
    fontWeight: "bold",
    marginBottom: 10,
  },

  text: {
    color: "#aaa",
  },
});