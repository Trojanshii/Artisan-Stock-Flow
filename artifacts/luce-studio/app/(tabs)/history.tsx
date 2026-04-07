import { Feather } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HistoryActionType, useStock } from "@/context/StockContext";
import { useLang } from "@/context/LanguageContext";
import { useColors } from "@/hooks/useColors";
import { useRole } from "@/context/RoleContext";

const ACTION_ICONS: Record<HistoryActionType, keyof typeof Feather.glyphMap> = {
  sale_added: "tag",
  sale_deleted: "trash-2",
  product_added: "plus-circle",
  product_deleted: "x-circle",
  product_updated: "edit-2",
  stock_adjusted: "sliders",
};

const ACTION_COLORS: Record<HistoryActionType, string> = {
  sale_added: "#2A7A4B",
  sale_deleted: "#C62828",
  product_added: "#2874A6",
  product_deleted: "#C62828",
  product_updated: "#7D3C98",
  stock_adjusted: "#E67E22",
};

const ACTION_BG: Record<HistoryActionType, string> = {
  sale_added: "#E8F5EC",
  sale_deleted: "#FDECEA",
  product_added: "#EBF5FB",
  product_deleted: "#FDECEA",
  product_updated: "#F5EEF8",
  stock_adjusted: "#FFF3E0",
};

function getActionLabel(type: HistoryActionType, t: ReturnType<typeof useLang>["t"]) {
  switch (type) {
    case "sale_added": return t.actionSaleAdded;
    case "sale_deleted": return t.actionSaleDeleted;
    case "product_added": return t.actionProductAdded;
    case "product_deleted": return t.actionProductDeleted;
    case "product_updated": return t.actionProductUpdated;
    case "stock_adjusted": return t.actionStockAdjusted;
  }
}

function formatDateTime(iso: string, lang: string) {
  const d = new Date(iso);
  return d.toLocaleString(lang === "zh" ? "zh-CN" : "en-GB", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type FilterType = "all" | HistoryActionType;

export default function HistoryScreen() {
  const { role } = useRole();
  if (role === "SHOP") return <Redirect href="/(tabs)/stock" />;
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { history } = useStock();
  const [filter, setFilter] = useState<FilterType>("all");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const filtered =
    filter === "all" ? history : history.filter((h) => h.type === filter);

  const FILTERS: { label: string; value: FilterType }[] = [
    { label: lang === "zh" ? "全部" : "All", value: "all" },
    { label: t.actionSaleAdded, value: "sale_added" },
    { label: t.actionProductAdded, value: "product_added" },
    { label: lang === "zh" ? "已删除" : "Deleted", value: "sale_deleted" },
    { label: t.actionStockAdjusted, value: "stock_adjusted" },
  ];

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
        <Text style={[styles.title, { color: colors.foreground }]}>
          {t.history}
        </Text>
        <Text style={[styles.count, { color: colors.mutedForeground }]}>
          {history.length} {lang === "zh" ? "条记录" : "entries"}
        </Text>

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTERS}
          keyExtractor={(f) => f.value}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.chip,
                {
                  backgroundColor:
                    filter === item.value ? colors.primary : colors.card,
                  borderColor:
                    filter === item.value ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setFilter(item.value)}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color:
                      filter === item.value
                        ? colors.primaryForeground
                        : colors.foreground,
                  },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.chips}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(h) => h.id}
        renderItem={({ item }) => (
          <View
            style={[
              styles.entry,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.iconBox,
                { backgroundColor: ACTION_BG[item.type] },
              ]}
            >
              <Feather
                name={ACTION_ICONS[item.type]}
                size={18}
                color={ACTION_COLORS[item.type]}
              />
            </View>
            <View style={styles.entryInfo}>
              <View style={styles.entryTop}>
                <Text
                  style={[styles.entryLabel, { color: ACTION_COLORS[item.type] }]}
                >
                  {getActionLabel(item.type, t)}
                </Text>
                <Text style={[styles.entryDate, { color: colors.mutedForeground }]}>
                  {formatDateTime(item.date, lang)}
                </Text>
              </View>
              <Text
                style={[styles.entryName, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {item.description}
              </Text>
              {!!item.detail && (
                <Text
                  style={[styles.entryDetail, { color: colors.mutedForeground }]}
                >
                  {item.detail}
                </Text>
              )}
            </View>
          </View>
        )}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPad + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View
            style={[
              styles.empty,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="clock" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {t.historyEmpty}
            </Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {t.historyEmptyDesc}
            </Text>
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 6,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  count: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  chips: { gap: 8, paddingRight: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  list: { padding: 20, gap: 8 },
  entry: {
    flexDirection: "row",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    alignItems: "flex-start",
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  entryInfo: { flex: 1, gap: 3 },
  entryTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  entryLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  entryDate: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  entryName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  entryDetail: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  empty: {
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
