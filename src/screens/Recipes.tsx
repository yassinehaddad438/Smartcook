import React from "react";
import { Button, StyleSheet, Text, View } from "react-native";


const recipes = [
  { id: 1, title: "Spaghetti Bolognese" },
  { id: 2, title: "Chicken Curry" },
  { id: 3, title: "Chocolate Cake" },
];

export default function Recipes() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Recipes</Text>
      {recipes.map((r) => (
        <Button key={r.id} title={r.title} onPress={() => console.log("dali slouma yassine")} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 15,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 20,
  },
});
