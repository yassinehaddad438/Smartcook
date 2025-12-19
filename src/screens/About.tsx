import React from "react";
import {
  ImageBackground,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function About() {
  return (
    <ImageBackground
      source={require("../../assets/images/hhhh.jpg")}
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>ℹ️ About This App</Text>

          <Text style={styles.text}>
            This app helps you discover and cook delicious recipes! Whether you're a
            beginner or a seasoned chef, you'll find something to inspire your next meal.
          </Text>

          <Text style={styles.text}>
            👨‍🍳 Made by:
          </Text>

          <Text style={styles.author}>• Med Yassine Haddad</Text>
          <Text style={styles.author}>• Med Ali Cherif</Text>
          <Text style={styles.author}>• Salim Boulabiar</Text>
        </View>
      </View>
    </ImageBackground>
  );
}
const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    padding: 20,
    borderRadius: 15,
    width: "100%",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0c0350ff",
    marginBottom: 15,
    textAlign: "center",
  },
  text: {
    fontSize: 16,
    color: "#dcc708ff",
    marginBottom: 10,
    textAlign: "center",
  },
  author: {
    fontSize: 16,
    color: "#dcc708ff",
    textAlign: "center",
    marginTop: 4,
  },
});
