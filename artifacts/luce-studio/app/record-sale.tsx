import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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
import { useStock } from "@/context/StockContext";
import { useColors } from "@/hooks/useColors";

export default function RecordSaleScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { productId: preselectedId } = useLocalSearchParams<{ productId?: string }>();
  const { products, addSale } = useStock();

  const [selectedProductId, setSelectedProductId] = useState(
    preselectedId ?? ""
  );
  const [qty, setQty] = useState("1");
  const [customer, setCustomer] = useState("");
  const [note, setNote] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const availableProducts = products.filter((p) => p.quantity > 0);
  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const pricePerUnit = customPrice
    ? parseFloat(customPrice)
    : selectedProduct?.salePrice ?? 0;
  const qtyNum = parseInt(qty) || 0;
  const total = pricePerUnit * qtyNum;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!selectedProductId) e.product = "Please select a product";
    if (!qty || parseInt(qty) < 1) e.qty = "Quantity must be at least 1";
    if (selectedProduct && parseInt(qty) > selectedProduct.quantity) {
      e.qty = `Only ${selectedProduct.quantity} in stock`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate() || !selectedProduct) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    addSale({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: qtyNum,
      pricePerUnit,
      total,
      customerName: customer.trim(),
      note: note.trim(),
    });
    Alert.alert("Sale Recorded", `€${total.toFixed(2)} sale logged.`, [
      { text: "Done", onPress: () => router.back() },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.navBar,
          {
            paddingTop: topPad + 10,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]}>
          Record Sale
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: bottomPad + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Select Product
        </Text>
        {errors.product && (
          <Text style={[styles.errorText, { color: colors.destructive }]}>
            {errors.product}
          </Text>
        )}
        {availableProducts.length === 0 ? (
          <View
            style={[
              styles.noProductsBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.noProducts, { color: colors.mutedForeground }]}>
              No products in stock
            </Text>
          </View>
        ) : (
          availableProducts.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.productOption,
                {
                  backgroundColor:
                    selectedProductId === p.id ? colors.secondary : colors.card,
                  borderColor:
                    selectedProductId === p.id ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                setSelectedProductId(p.id);
                setCustomPrice("");
              }}
            >
              <View style={styles.productOptionInfo}>
                <Text
                  style={[
                    styles.productOptionName,
                    { color: colors.foreground },
                  ]}
                >
                  {p.name}
                </Text>
                <Text
                  style={[
                    styles.productOptionMeta,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {p.quantity} in stock · €{p.salePrice.toFixed(2)}
                </Text>
              </View>
              {selectedProductId === p.id && (
                <Feather name="check-circle" size={20} color={colors.primary} />
              )}
            </TouchableOpacity>
          ))
        )}

        {selectedProduct && (
          <>
            <View style={styles.divider} />

            <FormInput
              label="Quantity"
              value={qty}
              onChangeText={setQty}
              keyboardType="number-pad"
              error={errors.qty}
              placeholder="1"
            />

            <FormInput
              label="Custom Price (optional)"
              value={customPrice}
              onChangeText={setCustomPrice}
              keyboardType="decimal-pad"
              placeholder={`Default: €${selectedProduct.salePrice.toFixed(2)}`}
            />

            <FormInput
              label="Customer Name (optional)"
              value={customer}
              onChangeText={setCustomer}
              placeholder="Walk-in"
              autoCapitalize="words"
            />

            <FormInput
              label="Note (optional)"
              value={note}
              onChangeText={setNote}
              placeholder="Gallery, event, commission..."
            />

            <View
              style={[
                styles.totalBox,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[styles.totalLabel, { color: "rgba(250,245,237,0.75)" }]}
              >
                Total
              </Text>
              <Text
                style={[styles.totalValue, { color: colors.primaryForeground }]}
              >
                €{total.toFixed(2)}
              </Text>
            </View>
          </>
        )}

        <TouchableOpacity
          style={[
            styles.submitBtn,
            {
              backgroundColor:
                !selectedProductId ? colors.muted : colors.primary,
            },
          ]}
          onPress={handleSubmit}
          disabled={!selectedProductId}
        >
          <Feather
            name="check"
            size={18}
            color={
              !selectedProductId
                ? colors.mutedForeground
                : colors.primaryForeground
            }
          />
          <Text
            style={[
              styles.submitText,
              {
                color: !selectedProductId
                  ? colors.mutedForeground
                  : colors.primaryForeground,
              },
            ]}
          >
            Record Sale
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  navTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  content: {
    padding: 20,
    gap: 14,
  },
  sectionLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  errorText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: -8,
  },
  productOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  productOptionInfo: {
    flex: 1,
    gap: 3,
  },
  productOptionName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  productOptionMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  noProductsBox: {
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  noProducts: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  divider: {
    height: 1,
    backgroundColor: "#D4C4A0",
    marginVertical: 6,
  },
  totalBox: {
    borderRadius: 14,
    padding: 16,
    gap: 2,
  },
  totalLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  totalValue: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 54,
    borderRadius: 16,
    marginTop: 8,
  },
  submitText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
