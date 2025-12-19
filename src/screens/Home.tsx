import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React from "react";
import { ImageBackground, StyleSheet, View } from "react-native";
import CenterAnimatedHeader from "../components/CenterAnimatedHeader";
import { RootStackParamList } from "../navigation";

type HomeScreenProp = NativeStackNavigationProp<RootStackParamList, "tabs">;


export default function Home() {
const navigation = useNavigation<HomeScreenProp>();
  return (
    <ImageBackground
      source={require("../../assets/images/hhhh.jpg")}
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.container}>
        <CenterAnimatedHeader
          onPress={() => navigation.navigate("bienvenu")}
        />
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
});
