// src/navigation/index.tsx
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React from "react";
import Bienvenu from "../screens/bienvenu";
import Tabs from "./tabs";

export type RootStackParamList = {
  tabs: undefined;
  bienvenu: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="tabs" screenOptions={{ headerShown: false }}>
        {/* Bottom Tabs Navigator */}
        <Stack.Screen name="tabs" component={Tabs} />
        {/* Screen outside tabs */}
        <Stack.Screen name="bienvenu" component={Bienvenu} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
