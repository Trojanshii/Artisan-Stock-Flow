import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";
import { useRole } from "@/context/RoleContext";

export default function FloatingActionButton() {
  const colors = useColors();
  const { t } = useLang();
  const { role } = useRole();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const isShop = role === "SHOP";

  if (isShop) return null;

  const rotate = React.useRef(new Animated.Value(0)).current;
  const option1Y = React.useRef(new Animated.Value(0)).current;
  const option1Opacity = React.useRef(new Animated.Value(0)).current;
  const option2Y = React.useRef(new Animated.Value(0)).current;
  const option2Opacity = React.useRef(new Animated.Value(0)).current;
  const backdropOpacity = React.useRef(new Animated.Value(0)).current;

  const openMenu = useCallback(() => {
    if (isShop) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      router.push("/record-sale");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setOpen(true);
    Animated.parallel([
      Animated.spring(rotate, { toValue: 1, useNativeDriver: true, tension: 120, friction: 8 }),
      Animated.spring(option1Y, { toValue: -1, useNativeDriver: true, tension: 100, friction: 7 }),
      Animated.timing(option1Opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(option2Y, { toValue: -1, useNativeDriver: true, tension: 80, friction: 7, delay: 60 }),
      Animated.timing(option2Opacity, { toValue: 1, duration: 180, delay: 60, useNativeDriver: true }),
      Animated.timing(backdropOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [rotate, option1Y, option1Opacity, option2Y, option2Opacity, backdropOpacity, isShop, router]);

  const closeMenu = useCallback(() => {
    Animated.parallel([
      Animated.spring(rotate, { toValue: 0, useNativeDriver: true, tension: 120, friction: 8 }),
      Animated.spring(option1Y, { toValue: 0, useNativeDriver: true, tension: 120, friction: 8 }),
      Animated.timing(option1Opacity, { toValue: 0, duration: 120, useNativeDriver: true }),
      Animated.spring(option2Y, { toValue: 0, useNativeDriver: true, tension: 120, friction: 8 }),
      Animated.timing(option2Opacity, { toValue: 0, duration: 120, useNativeDriver: true }),
      Animated.timing(backdropOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => setOpen(false));
  }, [rotate, option1Y, option1Opacity, option2Y, option2Opacity, backdropOpacity]);

  const toggle = () => (open ? closeMenu() : openMenu());

  const handleRecordSale = () => {
    closeMenu();
    setTimeout(() => router.push("/record-sale"), 180);
  };

  const handleAddProduct = () => {
    closeMenu();
    setTimeout(() => router.push("/add-product"), 180);
  };

  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "45deg"] });

  const tabBarH = Platform.OS === "web" ? 84 : 49;
  const bottomBase = (Platform.OS === "web" ? 34 : insets.bottom) + tabBarH + 14;

  const opt1TranslateY = option1Y.interpolate({
    inputRange: [-1, 0],
    outputRange: [-128, 0],
  });
  const opt2TranslateY = option2Y.interpolate({
    inputRange: [-1, 0],
    outputRange: [-68, 0],
  });

  return (
    <>
      {open && !isShop && (
        <Animated.View
          style={[styles.backdrop, { opacity: backdropOpacity }]}
          pointerEvents={open ? "auto" : "none"}
        >
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={closeMenu} />
        </Animated.View>
      )}

      <View style={[styles.container, { bottom: bottomBase }]}>
        {!isShop && (
          <>
            <Animated.View
              style={[
                styles.optionRow,
                { opacity: option1Opacity, transform: [{ translateY: opt1TranslateY }] },
              ]}
              pointerEvents={open ? "auto" : "none"}
            >
              <Text style={[styles.optionLabel, { color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border }]}>
                {t.recordSale}
              </Text>
              <TouchableOpacity
                style={[styles.optionBtn, { backgroundColor: colors.secondary }]}
                onPress={handleRecordSale}
              >
                <Feather name="tag" size={20} color={colors.foreground} />
              </TouchableOpacity>
            </Animated.View>

            <Animated.View
              style={[
                styles.optionRow,
                { opacity: option2Opacity, transform: [{ translateY: opt2TranslateY }] },
              ]}
              pointerEvents={open ? "auto" : "none"}
            >
              <Text style={[styles.optionLabel, { color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border }]}>
                {t.addProduct}
              </Text>
              <TouchableOpacity
                style={[styles.optionBtn, { backgroundColor: colors.secondary }]}
                onPress={handleAddProduct}
              >
                <Feather name="plus-square" size={20} color={colors.foreground} />
              </TouchableOpacity>
            </Animated.View>
          </>
        )}

        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={toggle}
          activeOpacity={0.85}
        >
          <Animated.View style={isShop ? undefined : { transform: [{ rotate: spin }] }}>
            <Feather
              name={isShop ? "tag" : "plus"}
              size={isShop ? 24 : 28}
              color={colors.primaryForeground}
            />
          </Animated.View>
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(26,20,16,0.35)",
    zIndex: 90,
  },
  container: {
    position: "absolute",
    right: 24,
    alignItems: "flex-end",
    zIndex: 100,
    gap: 10,
  },
  fab: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1A1410",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 8,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  optionBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1A1410",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 4,
  },
  optionLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
});
