import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SaleRow from "@/components/SaleRow";
import { useStock } from "@/context/StockContext";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";

export default function SalesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { sales, deleteSale } = useStock();
  const [filter, setFilter] = useState<"all" | "today" | "week">("all");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const now = new Date();

  const filteredSales = sales.filter((s) => {
    const d = new Date(s.date);
    if (filter === "today") {
      return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    if (filter === "week") {
      return (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) < 7;
    }
    return true;
  });

  const filteredRevenue = filteredSales.reduce((s, x) => s + x.total, 0);

  const handleDelete = (id: string, productName: string) => {
    Alert.alert(t.deleteSale, t.deleteSaleConfirm, [
      { text: t.cancel, style: "cancel" },
      { text: t.delete, style: "destructive", onPress: () => deleteSale(id, productName) },
    ]);
  };

  const FILTERS = [
    { label: t.allTime, value: "all" as const },
    { label: t.today, value: "today" as const },
    { label: t.thisWeek, value: "week" as const },
  ];

  const revenueLabel = filter === "all" ? t.totalRevenueFilter : filter === "today" ? t.todayRevenue : t.weekRevenue;
  const txCount = filteredSales.length;
  const txLabel = lang === "zh" ? `${txCount} 笔交易` : `${txCount} ${txCount !== 1 ? t.transactions : t.transaction}`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>{t.sales}</Text>

        <View style={[styles.revenueBox, { backgroundColor: colors.primary }]}>
          <Text style={[styles.revLabel, { color: "rgba(250,245,237,0.75)" }]}>{revenueLabel}</Text>
          <Text style={[styles.revValue, { color: colors.primaryForeground }]}>
            ¥{filteredRevenue.toLocaleString("en", { minimumFractionDigits: 2 })}
          </Text>
          <Text style={[styles.revCount, { color: "rgba(250,245,237,0.75)" }]}>{txLabel}</Text>
        </View>

        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f.value}
              style={[styles.filterBtn, { backgroundColor: filter === f.value ? colors.foreground : colors.card, borderColor: filter === f.value ? colors.foreground : colors.border }]}
              onPress={() => setFilter(f.value)}
            >
              <Text style={[styles.filterText, { color: filter === f.value ? colors.background : colors.foreground }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={filteredSales}
        keyExtractor={(s) => s.id}
        renderItem={({ item }) => (
          <SaleRow sale={item} onDelete={() => handleDelete(item.id, item.productName)} />
        )}
        contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 100 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="shopping-bag" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t.noSales}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1, gap: 12 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  revenueBox: { borderRadius: 16, padding: 18, gap: 4 },
  revLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  revValue: { fontSize: 32, fontFamily: "Inter_700Bold", letterSpacing: -1 },
  revCount: { fontSize: 12, fontFamily: "Inter_400Regular" },
  filterRow: { flexDirection: "row", gap: 8 },
  filterBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { padding: 20 },
  empty: { padding: 40, borderRadius: 16, borderWidth: 1, alignItems: "center", gap: 10 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
