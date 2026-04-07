import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Dimensions,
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
import ProductCard from "@/components/ProductCard";
import { Category, Product, useStock } from "@/context/StockContext";
import { useColors } from "@/hooks/useColors";
import { useLang } from "@/context/LanguageContext";
import { useRole } from "@/context/RoleContext";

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

const CATEGORY_ICONS: Record<Category, keyof typeof Feather.glyphMap> = {
  Keychains: "key",
  Bags: "shopping-bag",
  Mugs: "coffee",
  Cups: "droplet",
  Vases: "box",
  Stickers: "tag",
  Plates: "disc",
  Carpets: "grid",
  Accessories: "watch",
  Paintings: "image",
  Other: "package",
};

const CATEGORY_ZH: Record<Category, string> = {
  Keychains: "钥匙扣",
  Bags: "包",
  Mugs: "马克杯",
  Cups: "杯子",
  Vases: "花瓶",
  Stickers: "贴纸",
  Plates: "盘子",
  Carpets: "地毯",
  Accessories: "配饰",
  Paintings: "画",
  Other: "其他",
};

const COLS = 4;
const SCREEN_W = Dimensions.get("window").width;
const H_PAD = 16;
const GAP = 8;
const BOX_SIZE = Math.floor((SCREEN_W - H_PAD * 2 - GAP * (COLS - 1)) / COLS);

interface CategoryBoxProps {
  category: Category;
  products: Product[];
  onPress: () => void;
  showStatus: boolean;
}

function CategoryBox({ category, products, onPress, showStatus }: CategoryBoxProps) {
  const colors = useColors();
  const { lang } = useLang();
  const total = products.length;
  const totalStock = products.reduce((s, p) => s + p.quantity, 0);
  const hasLow = products.some((p) => p.quantity > 0 && p.quantity <= p.lowStockThreshold);
  const hasOut = products.some((p) => p.quantity === 0);
  const displayName = lang === "zh" ? CATEGORY_ZH[category] : category;

  const statusColor = hasOut ? colors.destructive : hasLow ? "#C47A2B" : "#4A7C59";

  return (
    <TouchableOpacity
      style={[
        styles.box,
        {
          width: BOX_SIZE,
          height: BOX_SIZE,
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.72}
    >
      {showStatus && total > 0 && (
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
      )}
      <View style={[styles.boxIconWrap, { backgroundColor: colors.muted }]}>
        <Feather name={CATEGORY_ICONS[category]} size={18} color={colors.primary} />
      </View>
      <Text
        style={[styles.boxName, { color: colors.foreground }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {displayName}
      </Text>
      <Text style={[styles.boxCount, { color: colors.mutedForeground }]}>
        {totalStock}
      </Text>
    </TouchableOpacity>
  );
}

export default function StockScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, lang, toggleLang } = useLang();
  const { role } = useRole();
  const { products } = useStock();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const isSearching = search.trim().length > 0;
  const showStatus = role === "LUCE";

  const searchResults = useMemo(
    () =>
      isSearching
        ? products.filter(
            (p) =>
              p.name.toLowerCase().includes(search.toLowerCase()) ||
              p.category.toLowerCase().includes(search.toLowerCase()) ||
              (p.description && p.description.toLowerCase().includes(search.toLowerCase()))
          )
        : [],
    [products, search, isSearching]
  );

  const categoryProducts = useMemo(
    () => (selectedCategory ? products.filter((p) => p.category === selectedCategory) : []),
    [products, selectedCategory]
  );

  const productsByCategory = useMemo(() => {
    const map: Record<Category, Product[]> = {} as any;
    for (const cat of CATEGORIES) {
      map[cat] = products.filter((p) => p.category === cat);
    }
    return map;
  }, [products]);

  const handleBack = () => setSelectedCategory(null);

  const headerTitle = isSearching
    ? lang === "zh" ? "搜索结果" : "Search Results"
    : selectedCategory
    ? lang === "zh" ? CATEGORY_ZH[selectedCategory] : selectedCategory
    : t.inventory;

  const showBackBtn = !isSearching && selectedCategory !== null;
  const showBrand = role === "SHOP" && !selectedCategory && !isSearching;

  const rows: Category[][] = [];
  for (let i = 0; i < CATEGORIES.length; i += COLS) {
    rows.push(CATEGORIES.slice(i, i + COLS));
  }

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
        {showBrand && (
          <View style={styles.brandRow}>
            <View>
              <Text style={[styles.brandName, { color: colors.foreground }]}>LUCE STUDIO</Text>
              <Text style={[styles.brandTagline, { color: colors.mutedForeground }]}>{t.appTagline}</Text>
            </View>
            <TouchableOpacity
              style={[styles.langBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={toggleLang}
            >
              <Feather name="globe" size={14} color={colors.primary} />
              <Text style={[styles.langBtnText, { color: colors.primary }]}>{t.switchLang}</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.titleRow}>
          {showBackBtn ? (
            <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
              <Feather name="arrow-left" size={22} color={colors.foreground} />
            </TouchableOpacity>
          ) : null}
          <Text style={[styles.title, { color: colors.foreground }]}>{headerTitle}</Text>
          {showBackBtn && (
            <Text style={[styles.categoryCount, { color: colors.mutedForeground }]}>
              {categoryProducts.length} {lang === "zh" ? "件" : "items"}
            </Text>
          )}
        </View>

        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            placeholder={t.searchPieces}
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={(v) => {
              setSearch(v);
              if (v.trim()) setSelectedCategory(null);
            }}
            style={[styles.searchInput, { color: colors.foreground }]}
          />
          {!!search && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isSearching ? (
        <FlatList
          data={searchResults}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
              onSell={() => router.push({ pathname: "/record-sale", params: { productId: item.id } })}
            />
          )}
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 100 }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="search" size={32} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t.noProductsFound}</Text>
            </View>
          }
        />
      ) : selectedCategory ? (
        <FlatList
          data={categoryProducts}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
              onSell={() => router.push({ pathname: "/record-sale", params: { productId: item.id } })}
            />
          )}
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 100 }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="package" size={32} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t.noProductsFound}</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>{t.addFirstPiece}</Text>
            </View>
          }
        />
      ) : (
        <ScrollView
          contentContainerStyle={[styles.grid, { paddingBottom: bottomPad + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          {rows.map((row, ri) => (
            <View key={ri} style={styles.row}>
              {row.map((cat) => (
                <CategoryBox
                  key={cat}
                  category={cat}
                  products={productsByCategory[cat]}
                  onPress={() => setSelectedCategory(cat)}
                  showStatus={showStatus}
                />
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: H_PAD,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  brandName: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
  },
  brandTagline: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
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
  langBtnText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 2,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
    flex: 1,
  },
  categoryCount: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  grid: {
    padding: H_PAD,
    gap: GAP,
  },
  row: {
    flexDirection: "row",
    gap: GAP,
  },
  box: {
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 6,
    position: "relative",
  },
  statusDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  boxIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  boxName: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    letterSpacing: -0.2,
  },
  boxCount: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  list: { padding: 16 },
  empty: {
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
