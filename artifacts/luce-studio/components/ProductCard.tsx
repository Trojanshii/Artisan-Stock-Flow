import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";
import { Product } from "@/context/StockContext";

const CATEGORY_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  Bowl: "circle",
  Vase: "box",
  Plate: "disc",
  Mug: "coffee",
  Sculpture: "star",
  Tile: "grid",
  Other: "package",
};

interface ProductCardProps {
  product: Product;
  onPress: () => void;
  onSell?: () => void;
}

export default function ProductCard({ product, onPress, onSell }: ProductCardProps) {
  const colors = useColors();
  const { t } = useLang();
  const isLow = product.quantity <= product.lowStockThreshold;
  const isOut = product.quantity === 0;

  const stockColor = isOut ? colors.destructive : isLow ? "#E67E22" : colors.primary;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {product.imageUri ? (
        <Image
          source={{ uri: product.imageUri }}
          style={[styles.productImage, { borderColor: colors.border }]}
          contentFit="cover"
          transition={200}
        />
      ) : (
        <View style={[styles.iconCircle, { backgroundColor: colors.muted }]}>
          <Feather name={CATEGORY_ICONS[product.category] ?? "package"} size={22} color={colors.primary} />
        </View>
      )}
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={[styles.category, { color: colors.mutedForeground }]}>
          {product.category}
        </Text>
        <View style={styles.row}>
          <Text style={[styles.price, { color: colors.primary }]}>
            ¥{product.salePrice.toFixed(2)}
          </Text>
          <View style={[styles.stockBadge, { backgroundColor: isOut ? "#FDECEA" : isLow ? "#FFF3E0" : "#E8F5EC" }]}>
            <Text style={[styles.stockText, { color: stockColor }]}>
              {product.quantity} {t.inStock}
            </Text>
          </View>
        </View>
      </View>
      {onSell && product.quantity > 0 && (
        <TouchableOpacity
          style={[styles.sellBtn, { backgroundColor: colors.primary }]}
          onPress={onSell}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="tag" size={16} color={colors.primaryForeground} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    marginBottom: 10,
  },
  productImage: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, gap: 3 },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  category: { fontSize: 12, fontFamily: "Inter_400Regular" },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  price: { fontSize: 15, fontFamily: "Inter_700Bold" },
  stockBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  stockText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  sellBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
