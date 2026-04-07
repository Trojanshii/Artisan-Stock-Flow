import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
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

const CATEGORIES: Category[] = [
  "Keychains",
  "Bags",
  "Mugs",
  "Cups",
  "Vases",
  "Stickers",
  "Plates",
  "Carpets",
  "Accessories",
  "Paintings",
  "Other",
];

export default function AddProductScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLang();
  const { addProduct } = useStock();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("Keychains");
  const [description, setDescription] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [lowStock, setLowStock] = useState("3");
  const [imageUri, setImageUri] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = t.nameRequired;
    if (!salePrice || isNaN(parseFloat(salePrice))) e.salePrice = t.validPriceRequired;
    if (!quantity || isNaN(parseInt(quantity))) e.quantity = t.quantityRequired;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    addProduct({
      name: name.trim(),
      category,
      description: description.trim(),
      costPrice: parseFloat(costPrice) || 0,
      salePrice: parseFloat(salePrice),
      quantity: parseInt(quantity),
      lowStockThreshold: parseInt(lowStock) || 3,
      imageUri: imageUri || undefined,
    });
    Alert.alert(t.productAdded, `${name} ${t.productAddedMsg}`, [
      { text: t.done, onPress: () => router.back() },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.navBar, { paddingTop: topPad + 10, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]}>{t.newProduct}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 40 }]} showsVerticalScrollIndicator={false}>
        <ImagePickerField value={imageUri} onChange={setImageUri} />

        <FormInput
          label={t.productName}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Terra Cotta Bowl"
          error={errors.name}
          autoCapitalize="words"
        />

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
            <FormInput label={t.salePrice} value={salePrice} onChangeText={setSalePrice} keyboardType="decimal-pad" placeholder="0.00" error={errors.salePrice} />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.halfField}>
            <FormInput label={t.quantity} value={quantity} onChangeText={setQuantity} keyboardType="number-pad" placeholder="0" error={errors.quantity} />
          </View>
          <View style={styles.halfField}>
            <FormInput label={t.lowStockAlert} value={lowStock} onChangeText={setLowStock} keyboardType="number-pad" placeholder="3" />
          </View>
        </View>

        {costPrice && salePrice && parseFloat(salePrice) > 0 && (
          <View style={[styles.marginBox, { backgroundColor: "#E8F5EC", borderColor: "#C4DEC9" }]}>
            <Text style={[styles.marginLabel, { color: "#2A7A4B" }]}>{t.profitMargin}</Text>
            <Text style={[styles.marginValue, { color: "#2A7A4B" }]}>
              {(((parseFloat(salePrice) - parseFloat(costPrice || "0")) / parseFloat(salePrice)) * 100).toFixed(1)}%
            </Text>
          </View>
        )}

        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
          <Feather name="check" size={18} color={colors.primaryForeground} />
          <Text style={[styles.saveBtnText, { color: colors.primaryForeground }]}>{t.saveProduct}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1 },
  navTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  content: { padding: 20, gap: 14 },
  field: { gap: 6 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  catChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  row: { flexDirection: "row", gap: 12 },
  halfField: { flex: 1 },
  marginBox: { borderRadius: 12, padding: 14, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  marginLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  marginValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 54, borderRadius: 16, marginTop: 8 },
  saveBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
