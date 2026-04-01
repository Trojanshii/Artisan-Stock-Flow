import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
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

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    products,
    totalInventoryValue,
    totalRevenue,
    lowStockItems,
    recentSales,
  } = useStock();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const todaySales = recentSales.filter((s) => {
    const d = new Date(s.date);
    const now = new Date();
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  });

  const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 20, paddingBottom: bottomPad + 80 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.brandRow}>
        <View>
          <Text style={[styles.brand, { color: colors.foreground }]}>
            Luce Studio
          </Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            Ceramic Art · Stock Manager
          </Text>
        </View>
        <View
          style={[styles.logoMark, { backgroundColor: colors.primary }]}
        >
          <Feather name="aperture" size={22} color={colors.primaryForeground} />
        </View>
      </View>

      <View style={styles.statsGrid}>
        <StatCard
          label="Inventory Value"
          value={`€${totalInventoryValue.toLocaleString()}`}
          icon="layers"
          accent
        />
        <StatCard
          label="Total Revenue"
          value={`€${totalRevenue.toLocaleString()}`}
          icon="trending-up"
        />
      </View>
      <View style={styles.statsGrid}>
        <StatCard
          label="Today's Sales"
          value={`€${todayRevenue.toLocaleString()}`}
          icon="shopping-bag"
        />
        <StatCard
          label="Low Stock"
          value={`${lowStockItems.length} items`}
          icon="alert-triangle"
          warning={lowStockItems.length > 0}
        />
      </View>

      {lowStockItems.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Low Stock Alerts
          </Text>
          {lowStockItems.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.alertRow,
                { backgroundColor: "#FFF3CD", borderColor: "#F5C842" },
              ]}
              onPress={() =>
                router.push({ pathname: "/product/[id]", params: { id: p.id } })
              }
            >
              <Feather name="alert-triangle" size={16} color="#C47A2B" />
              <Text style={[styles.alertText, { color: "#5C3D0E" }]}>
                {p.name} — only {p.quantity} left
              </Text>
              <Feather name="chevron-right" size={14} color="#C47A2B" />
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Recent Sales
          </Text>
          <TouchableOpacity onPress={() => router.push("/sales")}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>
              See all
            </Text>
          </TouchableOpacity>
        </View>
        {recentSales.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="shopping-bag" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No sales yet
            </Text>
          </View>
        ) : (
          recentSales.slice(0, 5).map((s) => <SaleRow key={s.id} sale={s} />)
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Quick Actions
        </Text>
        <View style={styles.quickRow}>
          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/add-product")}
          >
            <Feather name="plus" size={18} color={colors.primaryForeground} />
            <Text style={[styles.quickBtnText, { color: colors.primaryForeground }]}>
              Add Product
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.quickBtn,
              {
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
            onPress={() => router.push("/record-sale")}
          >
            <Feather name="tag" size={18} color={colors.primary} />
            <Text style={[styles.quickBtnText, { color: colors.primary }]}>
              Record Sale
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Inventory Overview
        </Text>
        <View
          style={[
            styles.invBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {products.slice(0, 5).map((p, i) => (
            <View
              key={p.id}
              style={[
                styles.invRow,
                i < products.slice(0, 5).length - 1
                  ? { borderBottomWidth: 1, borderBottomColor: colors.border }
                  : {},
              ]}
            >
              <Text
                style={[styles.invName, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {p.name}
              </Text>
              <View style={styles.invRight}>
                <View
                  style={[
                    styles.qtyBadge,
                    {
                      backgroundColor:
                        p.quantity === 0
                          ? "#FCE8E6"
                          : p.quantity <= p.lowStockThreshold
                          ? "#FFF3CD"
                          : "#E8F5E9",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.qtyText,
                      {
                        color:
                          p.quantity === 0
                            ? colors.destructive
                            : p.quantity <= p.lowStockThreshold
                            ? "#C47A2B"
                            : "#4A7C59",
                      },
                    ]}
                  >
                    {p.quantity}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    gap: 6,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  brand: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  logoMark: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  statsGrid: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  section: {
    marginTop: 20,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  seeAll: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  alertRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  emptyBox: {
    padding: 32,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  quickRow: {
    flexDirection: "row",
    gap: 10,
  },
  quickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  quickBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  invBox: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  invRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: "space-between",
  },
  invName: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  invRight: {},
  qtyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  qtyText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
});
