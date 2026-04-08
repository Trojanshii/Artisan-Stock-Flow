import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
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

const SCREEN_W = Dimensions.get("window").width;
const TILE_GAP = 10;
const TILE_COLS = 2;
const H_PAD = 16;
const TILE_W = Math.floor((SCREEN_W - H_PAD * 2 - TILE_GAP * (TILE_COLS - 1)) / TILE_COLS);
const TILE_IMG_H = TILE_W;
const TILE_INFO_H = 88;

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

type InvoiceData = { items: CartItem[]; customer: string; note: string; total: number; date: string };

type Step = "browse" | "review" | "invoice";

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
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);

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
      const total = cartItems.reduce((s, i) => s + i.pricePerUnit * i.quantity, 0);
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
      setInvoiceData({ items: cartItems, customer: customer.trim(), note: note.trim(), total, date: new Date().toISOString() });
      setCart({});
      setCustomer("");
      setNote("");
      setSubmitting(false);
      setStep("invoice");
    } catch {
      setSubmitting(false);
      Alert.alert("Error", "Failed to record sale. Please try again.");
    }
  }

  const categoriesWithActive = useMemo(() => {
    const presentCategories = Array.from(new Set(availableProducts.map((p) => p.category)));
    return ["All" as const, ...ALL_CATEGORIES.filter((c) => presentCategories.includes(c))];
  }, [availableProducts]);

  // ── Invoice step ────────────────────────────────────────────────────────────
  if (step === "invoice" && invoiceData) {
    const dateStr = new Date(invoiceData.date).toLocaleString();
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={[styles.reviewContent, { paddingTop: topPad + 24 }]}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ alignItems: "center", marginBottom: 28 }}>
              <View style={[styles.invoiceCheckCircle, { backgroundColor: colors.primary }]}>
                <Feather name="check" size={32} color="#fff" />
              </View>
              <Text style={[styles.invoiceTitle, { color: colors.foreground }]}>Sale Recorded</Text>
              <Text style={[styles.invoiceDate, { color: colors.mutedForeground }]}>{dateStr}</Text>
              {!!invoiceData.customer && (
                <Text style={[styles.invoiceCustomer, { color: colors.mutedForeground }]}>
                  Customer: {invoiceData.customer}
                </Text>
              )}
              {!!invoiceData.note && (
                <Text style={[styles.invoiceCustomer, { color: colors.mutedForeground }]}>
                  Note: {invoiceData.note}
                </Text>
              )}
            </View>

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ITEMS</Text>
            {invoiceData.items.map((item) => (
              <View key={item.product.id} style={[styles.reviewRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.reviewCatDot, { backgroundColor: CATEGORY_COLORS[item.product.category as Category] ?? colors.primary }]} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.reviewItemName, { color: colors.foreground }]} numberOfLines={1}>{item.product.name}</Text>
                  <Text style={[styles.reviewItemMeta, { color: colors.mutedForeground }]}>
                    ¥{item.pricePerUnit.toFixed(2)} × {item.quantity}
                  </Text>
                </View>
                <Text style={[styles.reviewItemTotal, { color: colors.primary }]}>
                  ¥{(item.pricePerUnit * item.quantity).toFixed(2)}
                </Text>
              </View>
            ))}

            <View style={[styles.totalBox, { backgroundColor: colors.primary, marginTop: 12 }]}>
              <Text style={[styles.totalLabel, { color: "rgba(250,245,237,0.75)" }]}>
                {invoiceData.items.length} item{invoiceData.items.length > 1 ? "s" : ""}
              </Text>
              <Text style={[styles.totalValue, { color: colors.primaryForeground }]}>
                ¥{invoiceData.total.toFixed(2)}
              </Text>
            </View>
          </ScrollView>

          <View style={[styles.confirmBar, { paddingBottom: bottomPad + 12, backgroundColor: colors.background, borderTopColor: colors.border }]}>
            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
              onPress={() => { setInvoiceData(null); setStep("browse"); router.back(); }}
            >
              <Feather name="home" size={20} color={colors.primaryForeground} />
              <Text style={[styles.confirmBtnText, { color: colors.primaryForeground }]}>Done</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ── Review step ──────────────────────────────────────────────────────────────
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

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.reviewContent}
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
                <TouchableOpacity onPress={() => removeItemFromCart(item.product.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Feather name="trash-2" size={16} color={colors.destructive} />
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
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ── Browse step ──────────────────────────────────────────────────────────────
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Fixed header: nav + search + categories */}
      <View style={[styles.browseHeader, { paddingTop: topPad + 10, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={[styles.navBar, { paddingTop: 0, paddingBottom: 10 }]}>
          <TouchableOpacity onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.navTitle, { color: colors.foreground }]}>Record Sale</Text>
          <TouchableOpacity
            style={[styles.cartBadgeBtn, { opacity: cartCount > 0 ? 1 : 0 }]}
            onPress={() => { if (cartCount > 0) { setSubmitting(false); setStep("review"); } }}
          >
            <Feather name="shopping-cart" size={22} color={colors.primary} />
            {cartCount > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                <Text style={[styles.badgeText, { color: colors.primaryForeground }]}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border, marginHorizontal: H_PAD, marginBottom: 10 }]}>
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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categoriesWithActive.map((cat) => {
            const isActive = activeCategory === cat;
            const catColor = cat === "All" ? colors.foreground : CATEGORY_COLORS[cat as Category];
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryChip, { backgroundColor: isActive ? catColor : colors.card, borderColor: isActive ? catColor : colors.border }]}
                onPress={() => setActiveCategory(cat as Category | "All")}
              >
                <Text style={[styles.categoryChipText, { color: isActive ? "#FFFFFF" : colors.foreground }]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Scrollable product grid */}
      <FlatList
        data={filteredProducts}
        keyExtractor={(p) => p.id}
        numColumns={TILE_COLS}
        style={{ flex: 1 }}
        contentContainerStyle={[styles.tileGrid, { paddingBottom: bottomPad + (cartCount > 0 ? 110 : 40) }]}
        columnWrapperStyle={styles.tileRow}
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
            <View style={[styles.tile, { width: TILE_W, borderColor: inCart ? colors.primary : colors.border }]}>
              {/* Image */}
              <View style={[styles.tileImgWrap, { height: TILE_IMG_H }]}>
                {product.imageUri ? (
                  <Image source={{ uri: product.imageUri }} style={styles.tileImg} contentFit="cover" />
                ) : (
                  <View style={[styles.tileImgPlaceholder, { backgroundColor: colors.muted }]}>
                    <Feather name="box" size={32} color={colors.mutedForeground} />
                  </View>
                )}
                {/* Category badge */}
                <View style={[styles.tileCatBadge, { backgroundColor: catColor }]}>
                  <Text style={styles.tileCatText} numberOfLines={1}>{product.category}</Text>
                </View>
              </View>
              {/* Info */}
              <View style={[styles.tileInfo, { backgroundColor: colors.card, height: TILE_INFO_H }]}>
                <Text style={[styles.tileName, { color: colors.foreground }]} numberOfLines={2}>{product.name}</Text>
                <View style={styles.tileMeta}>
                  <Text style={[styles.tilePrice, { color: colors.primary }]}>¥{product.salePrice.toFixed(0)}</Text>
                  <Text style={[styles.tileStock, { color: colors.mutedForeground }]}>{product.quantity} left</Text>
                </View>
                {inCart ? (
                  <View style={styles.tileStepper}>
                    <TouchableOpacity
                      style={[styles.tileStepBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                      onPress={() => removeFromCart(product.id)}
                    >
                      <Feather name="minus" size={12} color={colors.foreground} />
                    </TouchableOpacity>
                    <Text style={[styles.tileStepQty, { color: colors.foreground }]}>{cartItem.quantity}</Text>
                    <TouchableOpacity
                      style={[styles.tileStepBtn, { backgroundColor: colors.primary }]}
                      onPress={() => addToCart(product)}
                      disabled={cartItem.quantity >= product.quantity}
                    >
                      <Feather name="plus" size={12} color={colors.primaryForeground} />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.tileAddBtn, { backgroundColor: colors.primary }]}
                    onPress={() => addToCart(product)}
                  >
                    <Feather name="plus" size={16} color={colors.primaryForeground} />
                    <Text style={[styles.tileAddBtnText, { color: colors.primaryForeground }]}>Add</Text>
                  </TouchableOpacity>
                )}
              </View>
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
            onPress={() => { setSubmitting(false); setStep("review"); }}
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

  // Browse header (nav + search + categories combined)
  browseHeader: { borderBottomWidth: 1 },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  navTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  cartBadgeBtn: { position: "relative", padding: 4 },
  badge: {
    position: "absolute",
    top: -2, right: -4,
    minWidth: 18, height: 18, borderRadius: 9,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 4,
  },
  badgeText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  searchBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  categoryRow: { paddingHorizontal: H_PAD, paddingBottom: 10, paddingTop: 2, gap: 8, flexDirection: "row" },
  categoryChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  categoryChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  // Product image tile grid
  tileGrid: { paddingHorizontal: H_PAD, paddingTop: 12, gap: TILE_GAP },
  tileRow: { gap: TILE_GAP },
  tile: { borderRadius: 14, borderWidth: 2, overflow: "hidden" },
  tileImgWrap: { width: "100%", position: "relative" },
  tileImg: { width: "100%", height: "100%" },
  tileImgPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  tileCatBadge: {
    position: "absolute", top: 8, left: 8,
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6,
  },
  tileCatText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#fff" },
  tileInfo: { padding: 10, gap: 4, justifyContent: "space-between" },
  tileName: { fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 17 },
  tileMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tilePrice: { fontSize: 14, fontFamily: "Inter_700Bold" },
  tileStock: { fontSize: 11, fontFamily: "Inter_400Regular" },
  tileStepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  tileStepBtn: { width: 26, height: 26, borderRadius: 7, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  tileStepQty: { fontSize: 13, fontFamily: "Inter_700Bold", minWidth: 18, textAlign: "center" },
  tileAddBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, height: 28, borderRadius: 8 },
  tileAddBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  // Cart bar
  cartBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1,
  },
  cartSummary: { gap: 2 },
  cartCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  cartTotal: { fontSize: 20, fontFamily: "Inter_700Bold" },
  reviewBtn: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  reviewBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  // Empty state
  emptyBox: { marginTop: 24, padding: 40, borderRadius: 16, borderWidth: 1, alignItems: "center", gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },

  // Review / Invoice shared
  reviewContent: { padding: 20, gap: 10 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 2 },
  sectionGap: { height: 6 },
  reviewRow: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 12, borderWidth: 1, padding: 12, gap: 10,
  },
  reviewCatDot: { width: 10, height: 10, borderRadius: 5 },
  reviewItemName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  reviewItemMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  reviewQtyRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  reviewQtyBtn: { width: 28, height: 28, borderRadius: 7, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  reviewQty: { fontSize: 14, fontFamily: "Inter_700Bold", minWidth: 20, textAlign: "center" },
  reviewItemTotal: { fontSize: 14, fontFamily: "Inter_700Bold" },
  inputBox: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, borderWidth: 1,
  },
  textInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  totalBox: { borderRadius: 14, padding: 16, gap: 4, marginTop: 8 },
  totalLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  totalValue: { fontSize: 30, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  confirmBar: { paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1 },
  confirmBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, height: 54, borderRadius: 16,
  },
  confirmBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  // Invoice
  invoiceCheckCircle: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  invoiceTitle: { fontSize: 22, fontFamily: "Inter_700Bold", marginBottom: 4 },
  invoiceDate: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 2 },
  invoiceCustomer: { fontSize: 13, fontFamily: "Inter_500Medium", marginTop: 4 },
});
