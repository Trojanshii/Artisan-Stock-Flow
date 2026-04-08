import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Category, Product, useStock } from "@/context/StockContext";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";
import { useRole } from "@/context/RoleContext";

// ─── Shared constants ──────────────────────────────────────────────────────────

const CATEGORIES: Category[] = [
  "Keychains", "Bags", "Mugs", "Cups", "Vases", "Stickers",
  "Plates", "Carpets", "Accessories", "Paintings", "Other",
];

const CATEGORY_ICONS: Record<Category, keyof typeof Feather.glyphMap> = {
  Keychains: "key", Bags: "shopping-bag", Mugs: "coffee", Cups: "droplet",
  Vases: "box", Stickers: "tag", Plates: "disc", Carpets: "grid",
  Accessories: "watch", Paintings: "image", Other: "package",
};

const CATEGORY_ZH: Record<Category, string> = {
  Keychains: "钥匙扣", Bags: "包", Mugs: "马克杯", Cups: "杯子",
  Vases: "花瓶", Stickers: "贴纸", Plates: "盘子", Carpets: "地毯",
  Accessories: "配饰", Paintings: "画", Other: "其他",
};

const SCREEN_W = Dimensions.get("window").width;
const H_PAD = 16;
const LUCE_COLS = 4;
const LUCE_GAP = 8;
const LUCE_BOX = Math.floor((SCREEN_W - H_PAD * 2 - LUCE_GAP * (LUCE_COLS - 1)) / LUCE_COLS);

const SHOP_COLS = 2;
const SHOP_GAP = 10;
const SHOP_TILE = Math.floor((SCREEN_W - H_PAD * 2 - SHOP_GAP * (SHOP_COLS - 1)) / SHOP_COLS);

// ─── Cart types ────────────────────────────────────────────────────────────────

type CartItem = {
  product: Product;
  quantity: number;
  discount: number;
  note: string;
};

// ─── SHOP: Product image tile ──────────────────────────────────────────────────

function ShopProductTile({ product, inCart, onPress }: {
  product: Product;
  inCart: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[
        shopStyles.tile,
        { width: SHOP_TILE, height: SHOP_TILE, borderColor: inCart ? colors.primary : "transparent" },
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {product.imageUri ? (
        <Image
          source={{ uri: product.imageUri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }]}>
          <Feather name={CATEGORY_ICONS[product.category] ?? "package"} size={36} color={colors.mutedForeground} />
        </View>
      )}
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.18)", "rgba(0,0,0,0.72)"]}
        locations={[0.2, 0.5, 1]}
        style={[StyleSheet.absoluteFill, { borderRadius: 14 }]}
      />
      <View style={shopStyles.tileBottom}>
        <Text style={shopStyles.tileName} numberOfLines={2}>{product.name}</Text>
        <Text style={shopStyles.tilePrice}>¥{product.salePrice.toFixed(0)}</Text>
      </View>
      {inCart && (
        <View style={[shopStyles.cartBadge, { backgroundColor: colors.primary }]}>
          <Feather name="check" size={12} color="#fff" />
        </View>
      )}
    </TouchableOpacity>
  );
}

// ─── SHOP: Add-to-cart modal ───────────────────────────────────────────────────

function AddToCartModal({ product, onClose, onAdd }: {
  product: Product | null;
  onClose: () => void;
  onAdd: (qty: number, note: string, discount: number) => void;
}) {
  const colors = useColors();
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [discountText, setDiscountText] = useState("");

  const discount = parseFloat(discountText) || 0;
  const subtotal = product ? product.salePrice * qty : 0;
  const total = Math.max(0, subtotal - discount);

  function handleAdd() {
    if (!product) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onAdd(qty, note.trim(), discount);
    setQty(1);
    setNote("");
    setDiscountText("");
  }

  if (!product) return null;

  return (
    <Modal transparent animationType="slide" visible={!!product} onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={shopStyles.modalBackdrop} />
      </TouchableWithoutFeedback>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={shopStyles.modalSheetWrap}
      >
        <View style={[shopStyles.modalSheet, { backgroundColor: colors.card }]}>
          <View style={[shopStyles.modalHandle, { backgroundColor: colors.border }]} />

          {/* Product header */}
          <View style={shopStyles.modalHeader}>
            {product.imageUri ? (
              <Image
                source={{ uri: product.imageUri }}
                style={[shopStyles.modalThumb, { borderColor: colors.border }]}
                contentFit="cover"
              />
            ) : (
              <View style={[shopStyles.modalThumb, { backgroundColor: colors.muted, borderColor: colors.border, alignItems: "center", justifyContent: "center" }]}>
                <Feather name={CATEGORY_ICONS[product.category] ?? "package"} size={24} color={colors.mutedForeground} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[shopStyles.modalName, { color: colors.foreground }]} numberOfLines={2}>{product.name}</Text>
              <Text style={[shopStyles.modalCategory, { color: colors.mutedForeground }]}>{product.category}</Text>
              <Text style={[shopStyles.modalBasePrice, { color: colors.primary }]}>¥{product.salePrice.toFixed(2)} each</Text>
            </View>
          </View>

          <View style={[shopStyles.modalDivider, { backgroundColor: colors.border }]} />

          {/* Quantity */}
          <View style={shopStyles.modalRow}>
            <Text style={[shopStyles.modalLabel, { color: colors.foreground }]}>Quantity</Text>
            <View style={shopStyles.stepper}>
              <TouchableOpacity
                style={[shopStyles.stepBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => setQty(q => Math.max(1, q - 1))}
              >
                <Feather name="minus" size={16} color={colors.foreground} />
              </TouchableOpacity>
              <Text style={[shopStyles.stepQty, { color: colors.foreground }]}>{qty}</Text>
              <TouchableOpacity
                style={[shopStyles.stepBtn, { backgroundColor: colors.primary }]}
                onPress={() => setQty(q => Math.min(product.quantity, q + 1))}
                disabled={qty >= product.quantity}
              >
                <Feather name="plus" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Discount */}
          <View style={shopStyles.modalRow}>
            <Text style={[shopStyles.modalLabel, { color: colors.foreground }]}>Discount (¥)</Text>
            <View style={[shopStyles.discountInput, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Text style={[{ color: colors.mutedForeground, fontSize: 15 }]}>¥</Text>
              <TextInput
                style={[shopStyles.discountField, { color: colors.foreground }]}
                value={discountText}
                onChangeText={setDiscountText}
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Note */}
          <View style={[shopStyles.noteBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Feather name="message-square" size={15} color={colors.mutedForeground} />
            <TextInput
              style={[shopStyles.noteField, { color: colors.foreground }]}
              value={note}
              onChangeText={setNote}
              placeholder="Note (optional)"
              placeholderTextColor={colors.mutedForeground}
              multiline
            />
          </View>

          {/* Total + Add */}
          <View style={shopStyles.modalFooter}>
            <View>
              <Text style={[{ color: colors.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular" }]}>Total</Text>
              <Text style={[shopStyles.modalTotal, { color: colors.primary }]}>¥{total.toFixed(2)}</Text>
            </View>
            <TouchableOpacity
              style={[shopStyles.addBtn, { backgroundColor: colors.primary }]}
              onPress={handleAdd}
            >
              <Feather name="shopping-cart" size={18} color="#fff" />
              <Text style={[shopStyles.addBtnText]}>Add to Cart</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── SHOP: Review step ─────────────────────────────────────────────────────────

function ShopReview({ cart, onBack, onConfirm, submitting, onRemoveItem }: {
  cart: Record<string, CartItem>;
  onBack: () => void;
  onConfirm: (customer: string) => void;
  submitting: boolean;
  onRemoveItem: (productId: string) => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [customer, setCustomer] = useState("");
  const cartItems = Object.values(cart);
  const cartTotal = cartItems.reduce((s, i) => s + Math.max(0, i.product.salePrice * i.quantity - i.discount), 0);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const tabBarH = Platform.OS === "web" ? 84 : 0;

  return (
    <View style={[reviewStyles.container, { backgroundColor: colors.background }]}>
      <View style={[reviewStyles.nav, { paddingTop: topPad + 10, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity onPress={onBack}>
          <Feather name="arrow-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[reviewStyles.navTitle, { color: colors.foreground }]}>Review Sale</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={reviewStyles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[reviewStyles.sectionLabel, { color: colors.mutedForeground }]}>ITEMS</Text>

          {cartItems.map((item) => {
            const itemTotal = Math.max(0, item.product.salePrice * item.quantity - item.discount);
            return (
              <View key={item.product.id} style={[reviewStyles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {item.product.imageUri ? (
                  <Image source={{ uri: item.product.imageUri }} style={reviewStyles.rowThumb} contentFit="cover" />
                ) : (
                  <View style={[reviewStyles.rowThumb, { backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }]}>
                    <Feather name="package" size={16} color={colors.mutedForeground} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[reviewStyles.rowName, { color: colors.foreground }]} numberOfLines={1}>{item.product.name}</Text>
                  <Text style={[reviewStyles.rowMeta, { color: colors.mutedForeground }]}>
                    {item.quantity}x · ¥{item.product.salePrice.toFixed(2)}
                    {item.discount > 0 ? ` − ¥${item.discount.toFixed(2)} disc.` : ""}
                  </Text>
                  {item.note ? (
                    <Text style={[reviewStyles.rowNote, { color: colors.mutedForeground }]} numberOfLines={1}>"{item.note}"</Text>
                  ) : null}
                </View>
                <Text style={[reviewStyles.rowTotal, { color: colors.primary }]}>¥{itemTotal.toFixed(2)}</Text>
                <TouchableOpacity onPress={() => onRemoveItem(item.product.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Feather name="trash-2" size={16} color={colors.destructive} />
                </TouchableOpacity>
              </View>
            );
          })}

          <View style={{ height: 12 }} />
          <Text style={[reviewStyles.sectionLabel, { color: colors.mutedForeground }]}>CUSTOMER (OPTIONAL)</Text>
          <View style={[reviewStyles.inputBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="user" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[reviewStyles.textInput, { color: colors.foreground }]}
              placeholder="Customer name"
              placeholderTextColor={colors.mutedForeground}
              value={customer}
              onChangeText={setCustomer}
              autoCapitalize="words"
            />
          </View>

          <View style={[reviewStyles.totalBox, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "rgba(250,245,237,0.7)", fontSize: 12, fontFamily: "Inter_400Regular" }}>
              {cartItems.length} item{cartItems.length !== 1 ? "s" : ""}
            </Text>
            <Text style={[reviewStyles.totalValue, { color: colors.primaryForeground }]}>
              ¥{cartTotal.toFixed(2)}
            </Text>
          </View>
        </ScrollView>

        <View style={[reviewStyles.confirmBar, { paddingBottom: tabBarH + bottomPad + 12, borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <TouchableOpacity
            style={[reviewStyles.confirmBtn, { backgroundColor: submitting ? colors.muted : colors.primary }]}
            onPress={() => onConfirm(customer.trim())}
            disabled={submitting}
          >
            <Feather name="check" size={20} color={submitting ? colors.mutedForeground : "#fff"} />
            <Text style={[reviewStyles.confirmBtnText, { color: submitting ? colors.mutedForeground : "#fff" }]}>
              {submitting ? "Recording…" : "Confirm Sale"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── SHOP: Invoice screen ───────────────────────────────────────────────────────

type InvoiceData = { items: CartItem[]; customer: string; total: number; date: string };

function ShopInvoice({ data, onDone }: { data: InvoiceData; onDone: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const tabBarH = Platform.OS === "web" ? 84 : 0;
  const dateStr = new Date(data.date).toLocaleString();

  return (
    <View style={[reviewStyles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[reviewStyles.content, { paddingTop: topPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ alignItems: "center", marginBottom: 28 }}>
          <View style={[invoiceStyles.checkCircle, { backgroundColor: colors.primary }]}>
            <Feather name="check" size={32} color="#fff" />
          </View>
          <Text style={[invoiceStyles.title, { color: colors.foreground }]}>Sale Recorded</Text>
          <Text style={[invoiceStyles.date, { color: colors.mutedForeground }]}>{dateStr}</Text>
          {!!data.customer && (
            <Text style={[invoiceStyles.customer, { color: colors.mutedForeground }]}>
              Customer: {data.customer}
            </Text>
          )}
        </View>

        <Text style={[reviewStyles.sectionLabel, { color: colors.mutedForeground }]}>ITEMS</Text>
        {data.items.map((item) => {
          const itemTotal = Math.max(0, item.product.salePrice * item.quantity - item.discount);
          return (
            <View key={item.product.id} style={[reviewStyles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {item.product.imageUri ? (
                <Image source={{ uri: item.product.imageUri }} style={reviewStyles.rowThumb} contentFit="cover" />
              ) : (
                <View style={[reviewStyles.rowThumb, { backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }]}>
                  <Feather name="package" size={16} color={colors.mutedForeground} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={[reviewStyles.rowName, { color: colors.foreground }]} numberOfLines={1}>{item.product.name}</Text>
                <Text style={[reviewStyles.rowMeta, { color: colors.mutedForeground }]}>
                  {item.quantity}x · ¥{item.product.salePrice.toFixed(2)}
                  {item.discount > 0 ? ` − ¥${item.discount.toFixed(2)} disc.` : ""}
                </Text>
              </View>
              <Text style={[reviewStyles.rowTotal, { color: colors.primary }]}>¥{itemTotal.toFixed(2)}</Text>
            </View>
          );
        })}

        <View style={[reviewStyles.totalBox, { backgroundColor: colors.primary, marginTop: 12 }]}>
          <Text style={{ color: "rgba(250,245,237,0.7)", fontSize: 12, fontFamily: "Inter_400Regular" }}>
            {data.items.length} item{data.items.length !== 1 ? "s" : ""}
          </Text>
          <Text style={[reviewStyles.totalValue, { color: colors.primaryForeground }]}>¥{data.total.toFixed(2)}</Text>
        </View>
      </ScrollView>

      <View style={[reviewStyles.confirmBar, { paddingBottom: tabBarH + bottomPad + 12, borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity style={[reviewStyles.confirmBtn, { backgroundColor: colors.primary }]} onPress={onDone}>
          <Feather name="home" size={20} color="#fff" />
          <Text style={[reviewStyles.confirmBtnText, { color: "#fff" }]}>Back to Shop</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── SHOP stock screen ─────────────────────────────────────────────────────────

function ShopStockScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { products, addSale } = useStock();
  const { lang, toggleLang, t } = useLang();

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category | "All">("All");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [step, setStep] = useState<"browse" | "review" | "invoice">("browse");
  const [submitting, setSubmitting] = useState(false);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const tabBarH = Platform.OS === "web" ? 84 : 0;

  const availableProducts = useMemo(() => products.filter((p) => p.quantity > 0), [products]);

  const presentCategories = useMemo(
    () => ["All" as const, ...CATEGORIES.filter((c) => availableProducts.some((p) => p.category === c))],
    [availableProducts]
  );

  const filtered = useMemo(() => {
    let list = availableProducts;
    if (activeCategory !== "All") list = list.filter((p) => p.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    return list;
  }, [availableProducts, activeCategory, search]);

  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cartItems.reduce((s, i) => s + Math.max(0, i.product.salePrice * i.quantity - i.discount), 0);

  function handleAddToCart(qty: number, note: string, discount: number) {
    if (!selectedProduct) return;
    setCart((prev) => ({
      ...prev,
      [selectedProduct.id]: { product: selectedProduct, quantity: qty, note, discount },
    }));
    setSelectedProduct(null);
  }

  function removeFromCart(productId: string) {
    setCart((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  }

  async function handleConfirm(customer: string) {
    if (cartItems.length === 0) return;
    setSubmitting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const total = cartItems.reduce((s, i) => s + Math.max(0, i.product.salePrice * i.quantity - i.discount), 0);
      for (const item of cartItems) {
        const itemTotal = Math.max(0, item.product.salePrice * item.quantity - item.discount);
        await addSale({
          productId: item.product.id,
          productName: item.product.name,
          quantity: item.quantity,
          pricePerUnit: item.product.salePrice,
          total: itemTotal,
          customerName: customer,
          note: item.note,
        });
      }
      setInvoiceData({ items: cartItems, customer, total, date: new Date().toISOString() });
      setCart({});
      setSubmitting(false);
      setStep("invoice");
    } catch {
      setSubmitting(false);
      Alert.alert("Error", "Failed to record sale. Please try again.");
    }
  }

  if (step === "invoice" && invoiceData) {
    return <ShopInvoice data={invoiceData} onDone={() => { setInvoiceData(null); setStep("browse"); }} />;
  }

  if (step === "review") {
    return (
      <ShopReview
        cart={cart}
        onBack={() => setStep("browse")}
        onConfirm={handleConfirm}
        submitting={submitting}
        onRemoveItem={removeFromCart}
      />
    );
  }

  const numColumns = SHOP_COLS;

  return (
    <View style={[shopStyles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[shopStyles.header, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={shopStyles.brandRow}>
          <View>
            <Text style={[shopStyles.brandName, { color: colors.foreground }]}>LUCE STUDIO</Text>
            <Text style={[shopStyles.brandTagline, { color: colors.mutedForeground }]}>{t.appTagline}</Text>
          </View>
          <View style={shopStyles.headerRight}>
            <TouchableOpacity
              style={[shopStyles.langBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={toggleLang}
            >
              <Feather name="globe" size={14} color={colors.primary} />
              <Text style={[shopStyles.langBtnText, { color: colors.primary }]}>{t.switchLang}</Text>
            </TouchableOpacity>
            {cartCount > 0 && (
              <TouchableOpacity
                style={[shopStyles.cartBtn, { backgroundColor: colors.primary }]}
                onPress={() => { setSubmitting(false); setStep("review"); }}
              >
                <Feather name="shopping-cart" size={16} color="#fff" />
                <Text style={[shopStyles.cartBtnText]}>
                  {cartCount} · ¥{cartTotal.toFixed(0)}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Search */}
        <View style={[shopStyles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[shopStyles.searchInput, { color: colors.foreground }]}
            placeholder={t.searchPieces}
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
          {!!search && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>

        {/* Category filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={shopStyles.chips}>
          {presentCategories.map((cat) => {
            const isActive = activeCategory === cat;
            const label = cat === "All" ? (lang === "zh" ? "全部" : "All") : (lang === "zh" ? CATEGORY_ZH[cat as Category] : cat);
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  shopStyles.chip,
                  {
                    backgroundColor: isActive ? colors.primary : colors.card,
                    borderColor: isActive ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setActiveCategory(cat as Category | "All")}
              >
                <Text style={[shopStyles.chipText, { color: isActive ? "#fff" : colors.foreground }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Product grid */}
      <FlatList
        data={filtered}
        keyExtractor={(p) => p.id}
        numColumns={numColumns}
        columnWrapperStyle={shopStyles.row}
        contentContainerStyle={[shopStyles.grid, { paddingBottom: bottomPad + tabBarH + (cartCount > 0 ? 100 : 40) }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={[shopStyles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="package" size={32} color={colors.mutedForeground} />
            <Text style={[shopStyles.emptyText, { color: colors.mutedForeground }]}>No products available</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ShopProductTile
            product={item}
            inCart={!!cart[item.id]}
            onPress={() => setSelectedProduct(item)}
          />
        )}
      />

      {/* Cart checkout bar */}
      {cartCount > 0 && (
        <View style={[shopStyles.checkoutBar, { bottom: tabBarH, paddingBottom: bottomPad + 12, backgroundColor: colors.background, borderTopColor: colors.border }]}>
          <View>
            <Text style={[shopStyles.checkoutCount, { color: colors.foreground }]}>{cartCount} item{cartCount !== 1 ? "s" : ""}</Text>
            <Text style={[shopStyles.checkoutTotal, { color: colors.primary }]}>¥{cartTotal.toFixed(2)}</Text>
          </View>
          <TouchableOpacity
            style={[shopStyles.checkoutBtn, { backgroundColor: colors.primary }]}
            onPress={() => { setSubmitting(false); setStep("review"); }}
          >
            <Text style={shopStyles.checkoutBtnText}>Review & Pay →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Add-to-cart modal */}
      <AddToCartModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAdd={handleAddToCart}
      />
    </View>
  );
}

// ─── LUCE: Inventory tile with stock status ────────────────────────────────────

const MAX_PINS = 3;

function LuceInventoryTile({
  product, onPress, isPinned, canPin, onTogglePin,
}: {
  product: Product;
  onPress: () => void;
  isPinned: boolean;
  canPin: boolean;
  onTogglePin: () => void;
}) {
  const isOut = product.quantity === 0;
  const isLow = !isOut && product.quantity <= product.lowStockThreshold;
  const isOk  = !isOut && !isLow && product.quantity <= product.lowStockThreshold * 2;

  const statusLabel = isOut ? "OUT OF STOCK" : isLow ? "LOW" : isOk ? "OK" : "GOOD";
  const statusColor = isOut ? "#9E9E9E" : isLow ? "#C62828" : isOk ? "#E67E22" : "#2A7A4B";
  const statusBg   = isOut ? "#EEEEEE" : isLow ? "#FDECEA" : isOk ? "#FEF3E8" : "#E8F5E9";

  const showPinBtn = isPinned || canPin;

  return (
    <View style={{ width: SHOP_TILE }}>
      <View style={{ position: "relative" }}>
        <ShopProductTile product={product} inCart={false} onPress={onPress} />
        {isOut && (
          <View style={[StyleSheet.absoluteFill, luceInvStyles.outOverlay]}>
            <View style={luceInvStyles.outBadge}>
              <Feather name="slash" size={16} color="#fff" />
              <Text style={luceInvStyles.outBadgeText}>OUT OF STOCK</Text>
            </View>
          </View>
        )}
        {showPinBtn && (
          <TouchableOpacity
            style={[luceInvStyles.pinBtn, { backgroundColor: isPinned ? "#2A7A4B" : "rgba(0,0,0,0.38)" }]}
            onPress={(e) => { e.stopPropagation?.(); onTogglePin(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            hitSlop={{ top: 6, left: 6, bottom: 6, right: 6 }}
          >
            <Feather name="bookmark" size={13} color="#fff" />
          </TouchableOpacity>
        )}
        {isPinned && (
          <View style={luceInvStyles.pinnedBadge}>
            <Text style={luceInvStyles.pinnedBadgeText}>PINNED</Text>
          </View>
        )}
      </View>
      <View style={[luceInvStyles.statusBar, { backgroundColor: statusBg, borderColor: statusColor + "44" }]}>
        <View style={[luceInvStyles.statusDot, { backgroundColor: statusColor }]} />
        <Text style={[luceInvStyles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        {!isOut && (
          <Text style={[luceInvStyles.stockQty, { color: statusColor }]}>{product.quantity} left</Text>
        )}
      </View>
    </View>
  );
}

const luceInvStyles = StyleSheet.create({
  outOverlay: {
    borderRadius: 14,
    backgroundColor: "rgba(180,180,180,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  outBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  outBadgeText: { color: "#fff", fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  statusBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 0.4, flex: 1 },
  stockQty: { fontSize: 11, fontFamily: "Inter_400Regular" },
  pinBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  pinnedBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "#2A7A4B",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pinnedBadgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.6 },
});

// ─── LUCE stock screen ─────────────────────────────────────────────────────────

const PINNED_KEY = "luce_pinned_products";

function LuceStockScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, lang } = useLang();
  const { products } = useStock();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category | "All">("All");
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    AsyncStorage.getItem(PINNED_KEY).then((raw) => {
      if (raw) setPinnedIds(JSON.parse(raw));
    });
  }, []);

  const togglePin = useCallback((id: string) => {
    setPinnedIds((prev) => {
      let next: string[];
      if (prev.includes(id)) {
        next = prev.filter((x) => x !== id);
      } else {
        if (prev.length >= MAX_PINS) return prev;
        next = [...prev, id];
      }
      AsyncStorage.setItem(PINNED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const presentCategories = useMemo(
    () => ["All" as const, ...CATEGORIES.filter((c) => products.some((p) => p.category === c))],
    [products]
  );

  const displayProducts = useMemo(() => {
    let list = products;
    if (activeCategory !== "All") list = list.filter((p) => p.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
    }
    const pinOrder = pinnedIds;
    return [...list].sort((a, b) => {
      const aPin = pinOrder.indexOf(a.id);
      const bPin = pinOrder.indexOf(b.id);
      const aOut = a.quantity === 0;
      const bOut = b.quantity === 0;
      if (aPin !== -1 && bPin !== -1) return aPin - bPin;
      if (aPin !== -1) return -1;
      if (bPin !== -1) return 1;
      if (aOut && !bOut) return 1;
      if (!aOut && bOut) return -1;
      return 0;
    });
  }, [products, activeCategory, search, pinnedIds]);

  return (
    <View style={[luceStyles.container, { backgroundColor: colors.background }]}>
      <View style={[luceStyles.header, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={luceStyles.titleRow}>
          <Text style={[luceStyles.title, { color: colors.foreground }]}>{t.inventory}</Text>
        </View>
        <View style={[luceStyles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            placeholder={t.searchPieces}
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
            style={[luceStyles.searchInput, { color: colors.foreground }]}
          />
          {!!search && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={shopStyles.chips}>
          {presentCategories.map((cat) => {
            const isActive = activeCategory === cat;
            const label = cat === "All" ? (lang === "zh" ? "全部" : "All") : (lang === "zh" ? CATEGORY_ZH[cat as Category] : cat);
            return (
              <TouchableOpacity
                key={cat}
                style={[shopStyles.chip, { backgroundColor: isActive ? colors.primary : colors.card, borderColor: isActive ? colors.primary : colors.border }]}
                onPress={() => setActiveCategory(cat as Category | "All")}
              >
                <Text style={[shopStyles.chipText, { color: isActive ? "#fff" : colors.foreground }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={displayProducts}
        keyExtractor={(p) => p.id}
        numColumns={SHOP_COLS}
        renderItem={({ item }) => (
          <LuceInventoryTile
            product={item}
            onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
            isPinned={pinnedIds.includes(item.id)}
            canPin={pinnedIds.length < MAX_PINS}
            onTogglePin={() => togglePin(item.id)}
          />
        )}
        contentContainerStyle={[shopStyles.grid, { paddingBottom: bottomPad + 100 }]}
        columnWrapperStyle={shopStyles.row}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={[luceStyles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="package" size={32} color={colors.mutedForeground} />
            <Text style={[luceStyles.emptyTitle, { color: colors.foreground }]}>{t.noProductsFound}</Text>
          </View>
        }
      />
    </View>
  );
}

// ─── Root screen (role split) ──────────────────────────────────────────────────

export default function StockScreen() {
  const { role } = useRole();
  if (role === "SHOP") return <ShopStockScreen />;
  return <LuceStockScreen />;
}

// ─── SHOP styles ───────────────────────────────────────────────────────────────

const shopStyles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: H_PAD,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandName: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
  },
  brandTagline: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  langBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  langBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  cartBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  cartBtnText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  chips: {
    gap: 8,
    paddingRight: 4,
    flexDirection: "row",
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  row: {
    gap: SHOP_GAP,
    paddingHorizontal: H_PAD,
    marginBottom: SHOP_GAP,
  },
  grid: {
    paddingTop: SHOP_GAP,
  },
  tile: {
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 2,
    position: "relative",
  },
  tileBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 10,
    gap: 2,
  },
  tileName: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.2,
    lineHeight: 18,
  },
  tilePrice: {
    color: "rgba(255,255,255,0.80)",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    marginTop: 2,
  },
  cartBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    margin: 20,
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  checkoutBar: {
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
  checkoutCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  checkoutTotal: { fontSize: 20, fontFamily: "Inter_700Bold" },
  checkoutBtn: {
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 14,
  },
  checkoutBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalSheetWrap: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
    gap: 14,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  modalThumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 1,
  },
  modalName: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    lineHeight: 22,
  },
  modalCategory: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  modalBasePrice: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    marginTop: 4,
  },
  modalDivider: { height: 1 },
  modalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  stepQty: { fontSize: 18, fontFamily: "Inter_700Bold", minWidth: 28, textAlign: "center" },
  discountInput: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    gap: 4,
    minWidth: 100,
  },
  discountField: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    minWidth: 60,
  },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 48,
  },
  noteField: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  modalFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  modalTotal: { fontSize: 22, fontFamily: "Inter_700Bold" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 14,
  },
  addBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});

// ─── LUCE styles ───────────────────────────────────────────────────────────────

const luceStyles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: H_PAD,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backBtn: {
    width: 36, height: 36,
    alignItems: "center", justifyContent: "center",
    marginRight: 2,
  },
  title: {
    fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.5, flex: 1,
  },
  count: { fontSize: 13, fontFamily: "Inter_400Regular" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  grid: { padding: H_PAD, gap: LUCE_GAP },
  row: { flexDirection: "row", gap: LUCE_GAP },
  box: {
    borderRadius: 14, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
    gap: 4, padding: 6, position: "relative",
  },
  statusDot: {
    position: "absolute", top: 7, right: 7,
    width: 7, height: 7, borderRadius: 4,
  },
  iconWrap: {
    width: 34, height: 34, borderRadius: 10,
    alignItems: "center", justifyContent: "center", marginBottom: 2,
  },
  boxName: { fontSize: 11, fontFamily: "Inter_600SemiBold", textAlign: "center", letterSpacing: -0.2 },
  boxCount: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center" },
  list: { padding: 16 },
  empty: {
    padding: 40, borderRadius: 16, borderWidth: 1, alignItems: "center", gap: 10,
  },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});

// ─── Review styles ─────────────────────────────────────────────────────────────

const reviewStyles = StyleSheet.create({
  container: { flex: 1 },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  navTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  content: { padding: 20, gap: 10 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 12,
  },
  rowThumb: { width: 44, height: 44, borderRadius: 8 },
  rowName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  rowMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  rowNote: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1, fontStyle: "italic" },
  rowTotal: { fontSize: 14, fontFamily: "Inter_700Bold" },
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
  totalValue: { fontSize: 30, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  confirmBar: {
    paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1,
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

const invoiceStyles = StyleSheet.create({
  checkCircle: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center", marginBottom: 14,
  },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", marginBottom: 4 },
  date: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 2 },
  customer: { fontSize: 13, fontFamily: "Inter_500Medium", marginTop: 4 },
});
