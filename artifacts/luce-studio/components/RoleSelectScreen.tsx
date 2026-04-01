import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRole } from "@/context/RoleContext";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";

export default function RoleSelectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setRole } = useRole();
  const { lang, toggleLang } = useLang();

  const topPad = Platform.OS === "web" ? 40 : insets.top;
  const bottomPad = Platform.OS === "web" ? 40 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPad, paddingBottom: bottomPad }]}>
      <TouchableOpacity
        style={[styles.langToggle, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={toggleLang}
      >
        <Feather name="globe" size={14} color={colors.primary} />
        <Text style={[styles.langToggleText, { color: colors.primary }]}>
          {lang === "zh" ? "English" : "中文"}
        </Text>
      </TouchableOpacity>

      <View style={styles.top}>
        <View style={[styles.logoMark, { backgroundColor: colors.primary }]}>
          <Feather name="aperture" size={36} color={colors.primaryForeground} />
        </View>
        <Text style={[styles.appName, { color: colors.foreground }]}>
          {lang === "zh" ? "璐瑟陶艺" : "Luce Studio"}
        </Text>
        <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
          {lang === "zh" ? "请选择您的身份" : "Who is using the app?"}
        </Text>
      </View>

      <View style={styles.cards}>
        <TouchableOpacity
          style={[styles.roleCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => setRole("SHOP")}
          activeOpacity={0.75}
        >
          <View style={[styles.roleIcon, { backgroundColor: "#FFF3CD" }]}>
            <Feather name="shopping-bag" size={32} color="#C47A2B" />
          </View>
          <Text style={[styles.roleName, { color: colors.foreground }]}>SHOP</Text>
          <Text style={[styles.roleDesc, { color: colors.mutedForeground }]}>
            {lang === "zh"
              ? "查看商品 · 记录销售\n不可修改库存"
              : "Browse products · Record sales\nNo inventory editing"}
          </Text>
          <View style={[styles.permList]}>
            <PermRow icon="check" label={lang === "zh" ? "查看商品" : "View products"} ok />
            <PermRow icon="check" label={lang === "zh" ? "记录销售" : "Record sales"} ok />
            <PermRow icon="x" label={lang === "zh" ? "管理库存" : "Manage stock"} ok={false} />
            <PermRow icon="x" label={lang === "zh" ? "添加/删除商品" : "Add / delete items"} ok={false} />
          </View>
          <View style={[styles.chooseBtn, { backgroundColor: "#FFF3CD", borderColor: "#F5C842" }]}>
            <Text style={[styles.chooseBtnText, { color: "#7D5A00" }]}>
              {lang === "zh" ? "以店员身份进入" : "Enter as Shop Staff"}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleCard, styles.roleCardAccent, { backgroundColor: colors.primary, borderColor: colors.primary }]}
          onPress={() => setRole("LUCE")}
          activeOpacity={0.8}
        >
          <View style={[styles.roleIcon, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
            <Feather name="key" size={32} color={colors.primaryForeground} />
          </View>
          <Text style={[styles.roleName, { color: colors.primaryForeground }]}>LUCE</Text>
          <Text style={[styles.roleDesc, { color: "rgba(250,245,237,0.75)" }]}>
            {lang === "zh"
              ? "完整管理权限\n所有功能无限制"
              : "Full management access\nAll features unlocked"}
          </Text>
          <View style={styles.permList}>
            <PermRow icon="check" label={lang === "zh" ? "查看全部" : "View everything"} ok accentMode />
            <PermRow icon="check" label={lang === "zh" ? "库存管理" : "Manage stock"} ok accentMode />
            <PermRow icon="check" label={lang === "zh" ? "添加/删除商品" : "Add / delete items"} ok accentMode />
            <PermRow icon="check" label={lang === "zh" ? "销售记录与历史" : "Sales & history"} ok accentMode />
          </View>
          <View style={[styles.chooseBtn, { backgroundColor: "rgba(255,255,255,0.2)", borderColor: "rgba(255,255,255,0.4)" }]}>
            <Text style={[styles.chooseBtnText, { color: colors.primaryForeground }]}>
              {lang === "zh" ? "以管理员身份进入" : "Enter as Luce Admin"}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function PermRow({ icon, label, ok, accentMode }: { icon: string; label: string; ok: boolean; accentMode?: boolean }) {
  const color = accentMode ? (ok ? "rgba(250,245,237,0.9)" : "rgba(250,245,237,0.45)") : (ok ? "#4A7C59" : "#C0392B");
  return (
    <View style={styles.permRow}>
      <Feather name={ok ? "check" : "x"} size={13} color={color} />
      <Text style={[styles.permLabel, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  langToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 10,
  },
  langToggleText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  top: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 36,
  },
  logoMark: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  appName: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  cards: {
    flex: 1,
    gap: 16,
  },
  roleCard: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 22,
    gap: 10,
  },
  roleCardAccent: {},
  roleIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  roleName: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
  },
  roleDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  permList: {
    gap: 6,
    flex: 1,
  },
  permRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  permLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  chooseBtn: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 4,
  },
  chooseBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
