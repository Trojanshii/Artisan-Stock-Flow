import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FormInput from "@/components/FormInput";
import ImagePickerField from "@/components/ImagePickerField";
import { Category, useStock } from "@/context/StockContext";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";
import { useRole } from "@/context/RoleContext";

const CATEGORIES: Category[] = ["Bowl", "Vase", "Plate", "Mug", "Sculpture", "Tile", "Other"];

export default function ProductDetailScreen() {
  const { role } = useRole();
  const isShop = role === "SHOP";
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLang();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { products, updateProduct, deleteProduct, adjustStock } = useStock();

  const product = products.find((p) => p.id === id);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState<Category>((product?.category as Category) ?? "Bowl");
  const [description, setDescription] = useState(product?.description ?? "");
  const [costPrice, setCostPrice] = useState(product?.costPrice?.toString() ?? "");
  const [salePrice, setSalePrice] = useState(product?.salePrice?.toString() ?? "");
  const [lowStock, setLowStock] = useState(product?.lowStockThreshold?.toString() ?? "3");
  const [imageUri, setImageUri] = useState(product?.imageUri ?? "");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (!product) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundText, { color: colors.foreground }]}>{t.productNotFound}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: colors.primary }}>{t.goBack}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isLow = product.quantity <= product.lowStockThreshold;
  const isOut = product.quantity === 0;

  const handleSave = () => {
    if (!name.trim() || !salePrice) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateProduct(product.id, {
      name: name.trim(),
      category,
      description: description.trim(),
      costPrice: parseFloat(costPrice) || 0,
      salePrice: parseFloat(salePrice),
      lowStockThreshold: parseInt(lowStock) || 3,
      imageUri: imageUri || undefined,
    });
    setEditing(false);
  };

  const handleDelete = () => {
    Alert.alert(t.deleteProduct, `${t.deleteProductConfirm}`, [
      { text: t.cancel, style: "cancel" },
      { text: t.delete, style: "destructive", onPress: () => { deleteProduct(product.id); router.back(); } },
    ]);
  };

  const handleAdjust = (delta: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    adjustStock(product.id, delta);
  };

  const stockStatusLabel = isOut ? t.outOfStock : isLow ? t.lowStockBadge : t.inStock;
  const stockStatusBg = isOut ? "#FDECEA" : isLow ? "#FFF3E0" : "#E8F5EC";
  const stockStatusColor = isOut ? colors.destructive : isLow ? "#E67E22" : colors.primary;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.navBar, { paddingTop: topPad + 10, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]} numberOfLines={1}>{product.name}</Text>
        <View style={styles.navActions}>
          {!isShop && (
            editing ? (
              <TouchableOpacity onPress={handleSave}>
                <Feather name="check" size={22} color={colors.primary} />
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity onPress={() => setEditing(true)}>
                  <Feather name="edit-2" size={20} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={handleDelete}>
                  <Feather name="trash-2" size={20} color={colors.destructive} />
                </TouchableOpacity>
              </>
            )
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 40 }]} showsVerticalScrollIndicator={false}>
        {!editing ? (
          <>
            {product.imageUri ? (
              <Image
                source={{ uri: product.imageUri }}
                style={[styles.heroImage, { borderColor: colors.border }]}
                contentFit="cover"
                transition={300}
              />
            ) : null}

            <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.heroTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.heroName, { color: colors.foreground }]}>{product.name}</Text>
                  <Text style={[styles.heroCategory, { color: colors.mutedForeground }]}>{product.category}</Text>
                </View>
                <View style={[styles.stockBadge, { backgroundColor: stockStatusBg }]}>
                  <Text style={[styles.stockBadgeText, { color: stockStatusColor }]}>{stockStatusLabel}</Text>
                </View>
              </View>
              {!!product.description && (
                <Text style={[styles.description, { color: colors.mutedForeground }]}>{product.description}</Text>
              )}
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.priceRow}>
                <View style={styles.priceItem}>
                  <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>{t.salePrice2}</Text>
                  <Text style={[styles.priceValue, { color: colors.primary }]}>¥{product.salePrice.toFixed(2)}</Text>
                </View>
                <View style={styles.priceItem}>
                  <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>{t.costPrice2}</Text>
                  <Text style={[styles.priceValue, { color: colors.foreground }]}>¥{product.costPrice.toFixed(2)}</Text>
                </View>
                <View style={styles.priceItem}>
                  <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>{t.margin}</Text>
                  <Text style={[styles.priceValue, { color: colors.primary }]}>
                    {product.salePrice > 0 ? (((product.salePrice - product.costPrice) / product.salePrice) * 100).toFixed(0) : 0}%
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.stockControl, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.stockLabel, { color: colors.mutedForeground }]}>{t.stockQuantity}</Text>
              <View style={styles.stockRow}>
                {!isShop && (
                  <TouchableOpacity
                    style={[styles.adjustBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                    onPress={() => handleAdjust(-1)}
                    disabled={product.quantity === 0}
                  >
                    <Feather name="minus" size={18} color={product.quantity === 0 ? colors.mutedForeground : colors.foreground} />
                  </TouchableOpacity>
                )}
                <Text style={[styles.stockQty, { color: colors.foreground }]}>{product.quantity}</Text>
                {!isShop && (
                  <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: colors.primary }]} onPress={() => handleAdjust(1)}>
                    <Feather name="plus" size={18} color={colors.primaryForeground} />
                  </TouchableOpacity>
                )}
              </View>
              <Text style={[styles.thresholdNote, { color: colors.mutedForeground }]}>
                {t.alertBelow} {product.lowStockThreshold} {t.alertWhen}
              </Text>
            </View>

            {product.quantity > 0 && (
              <TouchableOpacity
                style={[styles.sellBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push({ pathname: "/record-sale", params: { productId: product.id } })}
              >
                <Feather name="tag" size={18} color={colors.primaryForeground} />
                <Text style={[styles.sellBtnText, { color: colors.primaryForeground }]}>{t.recordASale}</Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <>
            <ImagePickerField value={imageUri} onChange={setImageUri} />

            <FormInput label={t.productName} value={name} onChangeText={setName} placeholder="e.g. Terra Cotta Bowl" />
            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{t.category}</Text>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.catChip, { backgroundColor: category === c ? colors.primary : colors.card, borderColor: category === c ? colors.primary : colors.border }]}
                    onPress={() => setCategory(c)}
                  >
                    <Text style={[styles.catChipText, { color: category === c ? colors.primaryForeground : colors.foreground }]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <FormInput label={t.description} value={description} onChangeText={setDescription} placeholder={t.descriptionPlaceholder} multiline style={{ height: 80, paddingTop: 12 }} />
            <View style={styles.row}>
              <View style={styles.halfField}>
                <FormInput label={t.costPrice} value={costPrice} onChangeText={setCostPrice} keyboardType="decimal-pad" placeholder="0.00" />
              </View>
              <View style={styles.halfField}>
                <FormInput label={t.salePrice} value={salePrice} onChangeText={setSalePrice} keyboardType="decimal-pad" placeholder="0.00" />
              </View>
            </View>
            <FormInput label={t.lowStockAlert} value={lowStock} onChangeText={setLowStock} keyboardType="number-pad" placeholder="3" />
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
              <Feather name="check" size={18} color={colors.primaryForeground} />
              <Text style={[styles.saveBtnText, { color: colors.primaryForeground }]}>{t.saveChanges}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  notFoundText: { fontSize: 16, fontFamily: "Inter_400Regular" },
  navBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1 },
  navTitle: { flex: 1, textAlign: "center", fontSize: 17, fontFamily: "Inter_600SemiBold", marginHorizontal: 16 },
  navActions: { flexDirection: "row", gap: 16, alignItems: "center" },
  content: { padding: 20, gap: 14 },
  heroImage: {
    width: "100%",
    height: 240,
    borderRadius: 16,
    borderWidth: 1,
  },
  heroCard: { borderRadius: 16, borderWidth: 1, padding: 18, gap: 12 },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  heroName: { fontSize: 20, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  heroCategory: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  stockBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, flexShrink: 0 },
  stockBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  description: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  divider: { height: 1 },
  priceRow: { flexDirection: "row", justifyContent: "space-between" },
  priceItem: { alignItems: "center", gap: 4 },
  priceLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  priceValue: { fontSize: 17, fontFamily: "Inter_700Bold" },
  stockControl: { borderRadius: 16, borderWidth: 1, padding: 18, alignItems: "center", gap: 12 },
  stockLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  stockRow: { flexDirection: "row", alignItems: "center", gap: 20 },
  adjustBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  stockQty: { fontSize: 36, fontFamily: "Inter_700Bold", minWidth: 60, textAlign: "center" },
  thresholdNote: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sellBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 54, borderRadius: 16 },
  sellBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  field: { gap: 6 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  catChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  row: { flexDirection: "row", gap: 12 },
  halfField: { flex: 1 },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 54, borderRadius: 16, marginTop: 8 },
  saveBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
