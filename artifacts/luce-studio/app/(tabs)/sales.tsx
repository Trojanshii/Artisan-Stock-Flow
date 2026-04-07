import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  ScrollView,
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
import { useRole } from "@/context/RoleContext";

type SalesFilter = "today" | "week" | "month" | "3months" | "6months" | "year" | "all";

export default function SalesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { role } = useRole();
  const { sales, deleteSale } = useStock();
  const [filter, setFilter] = useState<SalesFilter>("today");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const now = new Date();

  const filteredSales = sales.filter((s) => {
    const d = new Date(s.date);
    if (filter === "today") {
      return (
        d.getDate() === now.getDate() &&
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear()
      );
    }
    if (filter === "week") {
      return (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) < 7;
    }
    if (filter === "month") {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    if (filter === "3months") {
      return (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) < 90;
    }
    if (filter === "6months") {
      return (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) < 180;
    }
    if (filter === "year") {
      return d.getFullYear() === now.getFullYear();
    }
    return true;
  });

  const filteredRevenue = filteredSales.reduce((s, x) => s + x.total, 0);

  const handleDelete = (id: string, productName: string) => {
    if (Platform.OS === "web") {
      if (window.confirm(t.deleteSaleConfirm)) {
        deleteSale(id, productName);
      }
    } else {
      Alert.alert(t.deleteSale, t.deleteSaleConfirm, [
        { text: t.cancel, style: "cancel" },
        { text: t.delete, style: "destructive", onPress: () => deleteSale(id, productName) },
      ]);
    }
  };

  const LUCE_FILTERS: { label: string; value: SalesFilter }[] = [
    { label: lang === "zh" ? "今天" : "Today", value: "today" },
    { label: lang === "zh" ? "本周" : "This Week", value: "week" },
    { label: lang === "zh" ? "本月" : "This Month", value: "month" },
    { label: lang === "zh" ? "3个月" : "3 Months", value: "3months" },
    { label: lang === "zh" ? "6个月" : "6 Months", value: "6months" },
    { label: lang === "zh" ? "今年" : "This Year", value: "year" },
    { label: lang === "zh" ? "全部" : "All Time", value: "all" },
  ];

  const revenueLabelMap: Record<SalesFilter, string> = {
    today: lang === "zh" ? "今日营收" : "Today's Revenue",
    week: lang === "zh" ? "本周营收" : "This Week's Revenue",
    month: lang === "zh" ? "本月营收" : "This Month's Revenue",
    "3months": lang === "zh" ? "近3个月营收" : "3-Month Revenue",
    "6months": lang === "zh" ? "近6个月营收" : "6-Month Revenue",
    year: lang === "zh" ? "今年营收" : "This Year's Revenue",
    all: lang === "zh" ? "总营收" : "Total Revenue",
  };

  const revenueLabel = revenueLabelMap[filter];
  const txCount = filteredSales.length;
  const txLabel =
    lang === "zh"
      ? `${txCount} 笔交易`
      : `${txCount} ${txCount !== 1 ? t.transactions : t.transaction}`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 16,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>{t.sales}</Text>

        <View style={[styles.revenueBox, { backgroundColor: colors.primary }]}>
          <Text style={[styles.revLabel, { color: "rgba(250,245,237,0.75)" }]}>{revenueLabel}</Text>
          <Text style={[styles.revValue, { color: colors.primaryForeground }]}>
            ¥{filteredRevenue.toLocaleString("en", { minimumFractionDigits: 2 })}
          </Text>
          <Text style={[styles.revCount, { color: "rgba(250,245,237,0.75)" }]}>{txLabel}</Text>
        </View>

        {role === "LUCE" ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {LUCE_FILTERS.map((f) => (
              <TouchableOpacity
                key={f.value}
                style={[
                  styles.filterBtn,
                  {
                    backgroundColor:
                      filter === f.value ? colors.foreground : colors.card,
                    borderColor:
                      filter === f.value ? colors.foreground : colors.border,
                  },
                ]}
                onPress={() => setFilter(f.value)}
              >
                <Text
                  style={[
                    styles.filterText,
                    {
                      color:
                        filter === f.value ? colors.background : colors.foreground,
                    },
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.shopTodayBadge,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="clock" size={13} color={colors.primary} />
            <Text style={[styles.shopTodayText, { color: colors.primary }]}>
              {lang === "zh" ? "今天的销售" : "Today's Sales"}
            </Text>
          </View>
        )}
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
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  revenueBox: { borderRadius: 16, padding: 18, gap: 4 },
  revLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  revValue: { fontSize: 32, fontFamily: "Inter_700Bold", letterSpacing: -1 },
  revCount: { fontSize: 12, fontFamily: "Inter_400Regular" },
  filterRow: { flexDirection: "row", gap: 8, paddingRight: 4 },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  shopTodayBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  shopTodayText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { padding: 20 },
  empty: {
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
