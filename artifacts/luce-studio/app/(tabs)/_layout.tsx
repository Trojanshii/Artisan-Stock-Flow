import { BlurView } from "expo-blur";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Redirect, Tabs, useRouter } from "expo-router";
import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import { SymbolView } from "expo-symbols";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";

import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";
import { useRole } from "@/context/RoleContext";
import FloatingActionButton from "@/components/FloatingActionButton";

function LogoutButton() {
  const colors = useColors();
  const router = useRouter();
  const { logout } = useRole();
  return (
    <TouchableOpacity
      onPress={() => { logout(); router.replace("/login"); }}
      style={{ paddingHorizontal: 16, paddingVertical: 8 }}
    >
      <Feather name="log-out" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

function NativeTabLayout() {
  const { t } = useLang();
  const { role } = useRole();
  const isShop = role === "SHOP";
  return (
    <View style={{ flex: 1 }}>
      <NativeTabs>
        {!isShop && (
          <NativeTabs.Trigger name="index">
            <Icon sf={{ default: "house", selected: "house.fill" }} />
            <Label>{t.dashboard}</Label>
          </NativeTabs.Trigger>
        )}
        <NativeTabs.Trigger name="stock">
          <Icon sf={{ default: "cube", selected: "cube.fill" }} />
          <Label>{t.inventory}</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="sales">
          <Icon sf={{ default: "tag", selected: "tag.fill" }} />
          <Label>{t.sales}</Label>
        </NativeTabs.Trigger>
        {!isShop && (
          <NativeTabs.Trigger name="history">
            <Icon sf={{ default: "clock", selected: "clock.fill" }} />
            <Label>{t.history}</Label>
          </NativeTabs.Trigger>
        )}
      </NativeTabs>
      <FloatingActionButton />
    </View>
  );
}

function ClassicTabLayout() {
  const colors = useColors();
  const { t } = useLang();
  const { role } = useRole();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";
  const isShop = role === "SHOP";

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.mutedForeground,
          headerShown: false,
          tabBarStyle: {
            position: "absolute",
            backgroundColor: isIOS ? "transparent" : colors.background,
            borderTopWidth: isWeb ? 1 : 0,
            borderTopColor: colors.border,
            elevation: 0,
            ...(isWeb ? { height: 84 } : {}),
          },
          tabBarBackground: () =>
            isIOS ? (
              <BlurView
                intensity={100}
                tint={isDark ? "dark" : "light"}
                style={StyleSheet.absoluteFill}
              />
            ) : isWeb ? (
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: colors.background },
                ]}
              />
            ) : null,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t.dashboard,
            href: isShop ? null : "/(tabs)",
            tabBarIcon: ({ color }) =>
              isIOS ? (
                <SymbolView name="house" tintColor={color} size={24} />
              ) : (
                <Feather name="home" size={22} color={color} />
              ),
          }}
        />
        <Tabs.Screen
          name="stock"
          options={{
            title: t.inventory,
            tabBarIcon: ({ color }) =>
              isIOS ? (
                <SymbolView name="cube" tintColor={color} size={24} />
              ) : (
                <Feather name="layers" size={22} color={color} />
              ),
          }}
        />
        <Tabs.Screen
          name="sales"
          options={{
            title: t.sales,
            tabBarIcon: ({ color }) =>
              isIOS ? (
                <SymbolView name="tag" tintColor={color} size={24} />
              ) : (
                <Feather name="tag" size={22} color={color} />
              ),
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            title: t.history,
            href: isShop ? null : "/(tabs)/history",
            tabBarIcon: ({ color }) =>
              isIOS ? (
                <SymbolView name="clock" tintColor={color} size={24} />
              ) : (
                <Feather name="clock" size={22} color={color} />
              ),
          }}
        />
      </Tabs>
      <FloatingActionButton />
    </View>
  );
}

export default function TabLayout() {
  const { role } = useRole();
  if (!role) return <Redirect href="/login" />;

  if (isLiquidGlassAvailable()) {
    return <NativeTabLayout />;
  }
  return <ClassicTabLayout />;
}
