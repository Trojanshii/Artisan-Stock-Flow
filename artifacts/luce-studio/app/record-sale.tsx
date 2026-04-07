import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Category, Product, useStock } from "@/context/StockContext";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";

const ALL_CATEGORIES: Category[] = [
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

const CATEGORY_COLORS: Record<Category, string> = {
  Keychains: "#2A7A4B",
  Bags: "#2A7A4B",
  Mugs: "#7D3C98",
  Cups: "#2874A6",
  Vases: "#C62828",
  Stickers: "#1A7C7C",
  Plates: "#2874A6",
  Carpets: "#5A7A65",
  Accessories: "#2A7A4B",
  Paintings: "#2A7A4B",
  Other: "#5A7A65",
};

type CartItem = {
  product: Product;
  quantity: number;
  pricePerUnit: number;
};

type Step = "browse" | "review";

export default function RecordSaleScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLang();
  const { productId: preselectedId } = useLocalSearchParams<{ productId?: string }>();
  const { products, addSale } = useStock();

  const [step, setStep] = useState<Step>("browse");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category | "All">("All");
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [customer, setCustomer] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const availableProducts = useMemo(
    () => products.filter((p) => p.quantity > 0),
    [products]
  );

  const filteredProducts = useMemo(() => {
    let list = availableProducts;
    if (activeCategory !== "All") {
      list = list.filter((p) => p.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    return list;
  }, [availableProducts, activeCategory, search]);

  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cartItems.reduce((s, i) => s + i.pricePerUnit * i.quantity, 0);

  function addToCart(product: Product) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCart((prev) => {
      const existing = prev[product.id];
      const maxQty = product.quantity;
      if (existing && existing.quantity >= maxQty) return prev;
      return {
        ...prev,
        [product.id]: {
          product,
          quantity: existing ? existing.quantity + 1 : 1,
          pricePerUnit: product.salePrice,
        },
      };
    });
  }

  function removeFromCart(productId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return { ...prev, [productId]: { ...existing, quantity: existing.quantity - 1 } };
    });
  }

  function setCartQty(productId: string, qty: number) {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    if (qty <= 0) {
      setCart((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    } else {
      setCart((prev) => ({
        ...prev,
        [productId]: {
          ...prev[productId],
          product,
          quantity: Math.min(qty, product.quantity),
          pricePerUnit: prev[productId]?.pricePerUnit ?? product.salePrice,
        },
      }));
    }
  }

  function removeItemFromCart(productId: string) {
    setCart((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  }

  async function handleConfirm() {
    if (cartItems.length === 0) return;
    setSubmitting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      for (const item of cartItems) {
        await addSale({
          productId: item.product.id,
          productName: item.product.name,
          quantity: item.quantity,
          pricePerUnit: item.pricePerUnit,
          total: item.pricePerUnit * item.quantity,
          customerName: customer.trim(),
          note: note.trim(),
        });
      }
      Alert.alert(
        "Sale Recorded",
        `${cartItems.length} item${cartItems.length > 1 ? "s" : ""} · ¥${cartTotal.toFixed(2)}`,
        [{ text: "Done", onPress: () => router.back() }]
      );
    } catch {
      Alert.alert("Error", "Failed to record sale. Please try again.");
    }
    setSubmitting(false);
  }

  const categoriesWithActive = useMemo(() => {
    const presentCategories = Array.from(new Set(availableProducts.map((p) => p.category)));
    return ["All" as const, ...ALL_CATEGORIES.filter((c) => presentCategories.includes(c))];
  }, [availableProducts]);

  if (step === "review") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.navBar, { paddingTop: topPad + 10, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => setStep("browse")}>
            <Feather name="arrow-left" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.navTitle, { color: colors.foreground }]}>Review Sale</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={[styles.reviewContent, { paddingBottom: bottomPad + 120 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ITEMS</Text>

          {cartItems.map((item) => (
            <View key={item.product.id} style={[styles.reviewRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.reviewCatDot, { backgroundColor: CATEGORY_COLORS[item.product.category as Category] ?? colors.primary }]} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.reviewItemName, { color: colors.foreground }]} numberOfLines={1}>{item.product.name}</Text>
                <Text style={[styles.reviewItemMeta, { color: colors.mutedForeground }]}>
                  ¥{item.pricePerUnit.toFixed(2)} each
                </Text>
              </View>
              <View style={styles.reviewQtyRow}>
                <TouchableOpacity
                  style={[styles.reviewQtyBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                  onPress={() => setCartQty(item.product.id, item.quantity - 1)}
                >
                  <Feather name="minus" size={14} color={colors.foreground} />
                </TouchableOpacity>
                <Text style={[styles.reviewQty, { color: colors.foreground }]}>{item.quantity}</Text>
                <TouchableOpacity
                  style={[styles.reviewQtyBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                  onPress={() => setCartQty(item.product.id, item.quantity + 1)}
                  disabled={item.quantity >= item.product.quantity}
                >
                  <Feather name="plus" size={14} color={colors.foreground} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.reviewItemTotal, { color: colors.primary }]}>
                ¥{(item.pricePerUnit * item.quantity).toFixed(2)}
              </Text>
              <TouchableOpacity onPress={() => removeItemFromCart(item.product.id)}>
                <Feather name="x" size={16} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          ))}

          <View style={styles.sectionGap} />
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>CUSTOMER (OPTIONAL)</Text>

          <View style={[styles.inputBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="user" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.textInput, { color: colors.foreground }]}
              placeholder="Customer name"
              placeholderTextColor={colors.mutedForeground}
              value={customer}
              onChangeText={setCustomer}
              autoCapitalize="words"
            />
          </View>

          <View style={[styles.inputBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="message-square" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.textInput, { color: colors.foreground }]}
              placeholder="Note (optional)"
              placeholderTextColor={colors.mutedForeground}
              value={note}
              onChangeText={setNote}
            />
          </View>

          <View style={[styles.totalBox, { backgroundColor: colors.primary }]}>
            <Text style={[styles.totalLabel, { color: "rgba(250,245,237,0.75)" }]}>
              {cartItems.length} item{cartItems.length > 1 ? "s" : ""}
            </Text>
            <Text style={[styles.totalValue, { color: colors.primaryForeground }]}>
              ¥{cartTotal.toFixed(2)}
            </Text>
          </View>
        </ScrollView>

        <View style={[styles.confirmBar, { paddingBottom: bottomPad + 12, backgroundColor: colors.background, borderTopColor: colors.border }]}>
          <TouchableOpacity
            style={[styles.confirmBtn, { backgroundColor: submitting ? colors.muted : colors.primary }]}
            onPress={handleConfirm}
            disabled={submitting}
          >
            <Feather name="check" size={20} color={submitting ? colors.mutedForeground : colors.primaryForeground} />
            <Text style={[styles.confirmBtnText, { color: submitting ? colors.mutedForeground : colors.primaryForeground }]}>
              {submitting ? "Recording…" : "Confirm Sale"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.navBar, { paddingTop: topPad + 10, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]}>Record Sale</Text>
        <TouchableOpacity
          style={[styles.cartBadgeBtn, { opacity: cartCount > 0 ? 1 : 0 }]}
          onPress={() => cartCount > 0 && setStep("review")}
        >
          <Feather name="shopping-cart" size={22} color={colors.primary} />
          {cartCount > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <Text style={[styles.badgeText, { color: colors.primaryForeground }]}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={[styles.searchRow, { backgroundColor: colors.background }]}>
        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Search products…"
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={14} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
      >
        {categoriesWithActive.map((cat) => {
          const isActive = activeCategory === cat;
          const catColor = cat === "All" ? colors.foreground : CATEGORY_COLORS[cat as Category];
          return (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: isActive ? catColor : colors.card,
                  borderColor: isActive ? catColor : colors.border,
                },
              ]}
              onPress={() => setActiveCategory(cat as Category | "All")}
            >
              <Text style={[styles.categoryChipText, { color: isActive ? "#FFFFFF" : colors.foreground }]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={filteredProducts}
        keyExtractor={(p) => p.id}
        contentContainerStyle={[styles.productList, { paddingBottom: bottomPad + (cartCount > 0 ? 110 : 40) }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="package" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {search || activeCategory !== "All" ? "No products match your search" : "No products in stock"}
            </Text>
          </View>
        }
        renderItem={({ item: product }) => {
          const cartItem = cart[product.id];
          const inCart = !!cartItem;
          const catColor = CATEGORY_COLORS[product.category as Category] ?? colors.primary;
          return (
            <View style={[styles.productCard, { backgroundColor: colors.card, borderColor: inCart ? colors.primary : colors.border }]}>
              <View style={[styles.catStripe, { backgroundColor: catColor }]} />
              <View style={styles.productInfo}>
                <Text style={[styles.productName, { color: colors.foreground }]} numberOfLines={1}>
                  {product.name}
                </Text>
                <View style={styles.productMeta}>
                  <View style={[styles.categoryTag, { backgroundColor: catColor + "22" }]}>
                    <Text style={[styles.categoryTagText, { color: catColor }]}>{product.category}</Text>
                  </View>
                  <Text style={[styles.stockText, { color: colors.mutedForeground }]}>
                    {product.quantity} left
                  </Text>
                </View>
              </View>
              <Text style={[styles.priceText, { color: colors.primary }]}>
                ¥{product.salePrice.toFixed(2)}
              </Text>
              {inCart ? (
                <View style={styles.stepper}>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                    onPress={() => removeFromCart(product.id)}
                  >
                    <Feather name="minus" size={14} color={colors.foreground} />
                  </TouchableOpacity>
                  <Text style={[styles.stepQty, { color: colors.foreground }]}>{cartItem.quantity}</Text>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: colors.primary }]}
                    onPress={() => addToCart(product)}
                    disabled={cartItem.quantity >= product.quantity}
                  >
                    <Feather name="plus" size={14} color={colors.primaryForeground} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.addBtn, { backgroundColor: colors.primary }]}
                  onPress={() => addToCart(product)}
                >
                  <Feather name="plus" size={18} color={colors.primaryForeground} />
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      {cartCount > 0 && (
        <View style={[styles.cartBar, { paddingBottom: bottomPad + 12, backgroundColor: colors.background, borderTopColor: colors.border }]}>
          <View style={styles.cartSummary}>
            <Text style={[styles.cartCount, { color: colors.foreground }]}>
              {cartCount} item{cartCount > 1 ? "s" : ""}
            </Text>
            <Text style={[styles.cartTotal, { color: colors.primary }]}>¥{cartTotal.toFixed(2)}</Text>
          </View>
          <TouchableOpacity
            style={[styles.reviewBtn, { backgroundColor: colors.primary }]}
            onPress={() => setStep("review")}
          >
            <Text style={[styles.reviewBtnText, { color: colors.primaryForeground }]}>Review →</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  navTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  cartBadgeBtn: { position: "relative", padding: 4 },
  badge: {
    position: "absolute",
    top: -2,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  searchRow: { paddingHorizontal: 16, paddingVertical: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  categoryRow: { paddingHorizontal: 16, paddingBottom: 10, gap: 8, flexDirection: "row" },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  productList: { paddingHorizontal: 16, paddingTop: 4, gap: 8 },
  productCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    gap: 10,
    paddingRight: 12,
  },
  catStripe: { width: 4, alignSelf: "stretch" },
  productInfo: { flex: 1, paddingVertical: 13, gap: 4 },
  productName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  productMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  categoryTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  categoryTagText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  stockText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  priceText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  stepQty: { fontSize: 15, fontFamily: "Inter_700Bold", minWidth: 20, textAlign: "center" },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBox: {
    marginTop: 24,
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  cartBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  cartSummary: { gap: 2 },
  cartCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  cartTotal: { fontSize: 20, fontFamily: "Inter_700Bold" },
  reviewBtn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  reviewBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  reviewContent: { padding: 20, gap: 10 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 2 },
  sectionGap: { height: 6 },
  reviewRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  reviewCatDot: { width: 10, height: 10, borderRadius: 5 },
  reviewItemName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  reviewItemMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  reviewQtyRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  reviewQtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  reviewQty: { fontSize: 14, fontFamily: "Inter_700Bold", minWidth: 20, textAlign: "center" },
  reviewItemTotal: { fontSize: 14, fontFamily: "Inter_700Bold" },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  textInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  totalBox: { borderRadius: 14, padding: 16, gap: 4, marginTop: 8 },
  totalLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  totalValue: { fontSize: 30, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  confirmBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 54,
    borderRadius: 16,
  },
  confirmBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
