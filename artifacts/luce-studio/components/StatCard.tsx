import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface StatCardProps {
  label: string;
  value: string;
  icon: keyof typeof Feather.glyphMap;
  accent?: boolean;
  warning?: boolean;
}

export default function StatCard({
  label,
  value,
  icon,
  accent,
  warning,
}: StatCardProps) {
  const colors = useColors();

  const bgColor = warning
    ? "#FFF3E0"
    : accent
    ? colors.primary
    : colors.card;
  const fgColor = warning
    ? "#8C5800"
    : accent
    ? colors.primaryForeground
    : colors.foreground;
  const iconColor = warning ? "#E67E22" : accent ? colors.primaryForeground : colors.primary;

  return (
    <View style={[styles.card, { backgroundColor: bgColor, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: accent ? "rgba(255,255,255,0.2)" : colors.muted }]}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <Text style={[styles.value, { color: fgColor }]}>{value}</Text>
      <Text style={[styles.label, { color: warning ? "#8C5800" : accent ? "rgba(255,255,255,0.75)" : colors.mutedForeground }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    minWidth: 140,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
