import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";
import { Sale } from "@/context/StockContext";

interface SaleRowProps {
  sale: Sale;
  onDelete?: () => void;
}

function formatDate(iso: string, lang: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(lang === "zh" ? "zh-CN" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function SaleRow({ sale, onDelete }: SaleRowProps) {
  const colors = useColors();
  const { t, lang } = useLang();

  return (
    <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.dot, { backgroundColor: colors.secondary }]} />
      <View style={styles.info}>
        <Text style={[styles.product, { color: colors.foreground }]} numberOfLines={1}>
          {sale.productName}
        </Text>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {sale.quantity}x · {sale.customerName || t.walkIn} · {formatDate(sale.date, lang)}
        </Text>
        {!!sale.note && (
          <Text style={[styles.note, { color: colors.mutedForeground }]} numberOfLines={1}>
            {sale.note}
          </Text>
        )}
      </View>
      <Text style={[styles.total, { color: colors.primary }]}>
        ¥{sale.total.toFixed(2)}
      </Text>
      {onDelete && (
        <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Feather name="trash-2" size={15} color={colors.destructive} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    marginBottom: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  info: { flex: 1, gap: 2 },
  product: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  note: { fontSize: 11, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  total: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
