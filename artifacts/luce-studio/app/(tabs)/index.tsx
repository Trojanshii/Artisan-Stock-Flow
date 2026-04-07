import { Feather } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StatCard from "@/components/StatCard";
import SaleRow from "@/components/SaleRow";
import { useStock } from "@/context/StockContext";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";
import { useRole } from "@/context/RoleContext";

export default function DashboardScreen() {
  const { role } = useRole();
  if (role === "SHOP") return <Redirect href="/(tabs)/stock" />;
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, toggleLang } = useLang();
  const { products, totalInventoryValue, totalRevenue, lowStockItems, recentSales } = useStock();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const todaySales = recentSales.filter((s) => {
    const d = new Date(s.date);
    const now = new Date();
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 20, paddingBottom: bottomPad + 100 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.brandRow}>
        <View>
          <Text style={[styles.brand, { color: colors.foreground }]}>{t.appName}</Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>{t.appTagline}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.langBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={toggleLang}
          >
            <Feather name="globe" size={14} color={colors.primary} />
            <Text style={[styles.langBtnText, { color: colors.primary }]}>{t.switchLang}</Text>
          </TouchableOpacity>
          <View style={[styles.logoMark, { backgroundColor: colors.primary }]}>
            <Feather name="aperture" size={22} color={colors.primaryForeground} />
          </View>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <StatCard label={t.inventoryValue} value={`¥${totalInventoryValue.toLocaleString()}`} icon="layers" accent />
        <StatCard label={t.totalRevenue} value={`¥${totalRevenue.toLocaleString()}`} icon="trending-up" />
      </View>
      <View style={styles.statsGrid}>
        <StatCard label={t.todaySales} value={`¥${todayRevenue.toLocaleString()}`} icon="shopping-bag" />
        <StatCard
          label={t.lowStock}
          value={`${lowStockItems.length} ${t.items}`}
          icon="alert-triangle"
          warning={lowStockItems.length > 0}
        />
      </View>

      {lowStockItems.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t.lowStockAlerts}</Text>
          {lowStockItems.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[styles.alertRow, { backgroundColor: "#FDECEA", borderColor: "#C62828" }]}
              onPress={() => router.push({ pathname: "/product/[id]", params: { id: p.id } })}
            >
              <Feather name="alert-triangle" size={16} color="#C62828" />
              <Text style={[styles.alertText, { color: "#7B1010" }]}>
                {p.name} — {t.onlyLeft} {p.quantity} {t.pieces}
              </Text>
              <Feather name="chevron-right" size={14} color="#C62828" />
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t.recentSales}</Text>
          <TouchableOpacity onPress={() => router.push("/sales")}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>{t.seeAll}</Text>
          </TouchableOpacity>
        </View>
        {recentSales.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="shopping-bag" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>{t.noSales}</Text>
          </View>
        ) : (
          recentSales.slice(0, 5).map((s) => <SaleRow key={s.id} sale={s} />)
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t.inventoryOverview}</Text>
        <View style={[styles.invBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {products.slice(0, 5).map((p, i) => (
            <View
              key={p.id}
              style={[
                styles.invRow,
                i < products.slice(0, 5).length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : {},
              ]}
            >
              <Text style={[styles.invName, { color: colors.foreground }]} numberOfLines={1}>{p.name}</Text>
              <View style={[styles.qtyBadge, { backgroundColor: p.quantity === 0 ? "#FDECEA" : p.quantity <= p.lowStockThreshold ? "#FFF3E0" : "#E8F5EC" }]}>
                <Text style={[styles.qtyText, { color: p.quantity === 0 ? colors.destructive : p.quantity <= p.lowStockThreshold ? "#E67E22" : colors.primary }]}>
                  {p.quantity}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 6 },
  brandRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  brand: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  tagline: { fontSize: 12, fontFamily: "Inter_400Regular" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  langBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  langBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  logoMark: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  statsGrid: { flexDirection: "row", gap: 10, marginBottom: 10 },
  section: { marginTop: 20, gap: 10 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  seeAll: { fontSize: 13, fontFamily: "Inter_500Medium" },
  alertRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 10, borderWidth: 1, gap: 10 },
  alertText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  emptyBox: { padding: 32, borderRadius: 14, borderWidth: 1, alignItems: "center", gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  invBox: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  invRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 12, justifyContent: "space-between" },
  invName: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  qtyBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  qtyText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
