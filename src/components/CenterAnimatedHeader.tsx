import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

const TEXT_COLOR = "#12033C";
const SECONDARY_COLOR = "#205375";

type Props = {
  onPress: () => void;
};

export default function CenterAnimatedHeader({ onPress }: Props) {
  const scale = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(25)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 3000,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const onPressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.header,
          { opacity, transform: [{ scale }, { translateY }] },
        ]}
      >
        <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
          <Animated.View
            style={[styles.logoCircle, { transform: [{ scale: pressScale }] }]}
          >
            <Image
              source={require("../../assets/images/hh.jpg")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </Animated.View>
        </Pressable>

        <Text style={styles.appTitle}>SmartCook</Text>
        <Text style={styles.subtitle}>Cook smarter, eat better</Text>
        <Text style={styles.subtitle}>click the logo</Text>
      </Animated.View>
    </View>
  );
}

const FONT_SIZES = {
  subtitle: 14,
  large: 32,
};

const commonShadow = {
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.1,
  shadowRadius: 12,
  elevation: 4,
};

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 40,
    backgroundColor: TEXT_COLOR,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    ...commonShadow,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  logoImage: {
    width: 50,
    height: 50,
  },
  appTitle: {
    fontSize: FONT_SIZES.large,
    fontWeight: "bold",
    color: TEXT_COLOR,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: FONT_SIZES.subtitle,
    color: SECONDARY_COLOR,
    fontStyle: "italic",
    fontWeight: "500",
    textAlign: "center",
  },
});
