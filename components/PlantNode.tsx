import { View, Text, StyleSheet } from "react-native";

type PlantNodeProps = {
  name: string;
};

export default function PlantNode({ name }: PlantNodeProps) {
  return (
    <View style={styles.node}>
      <Text style={styles.text}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  node: {
    padding: 10,
    backgroundColor: "#1f2937",
    borderRadius: 10,
    margin: 10,
  },
  text: {
    color: "white",
  },
});