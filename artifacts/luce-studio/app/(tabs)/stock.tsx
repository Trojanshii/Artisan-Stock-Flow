import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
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

const CATEGORIES: Category[] = ["Bowl", "Vase", "Plate", "Mug", "Sculpture", "Tile", "Other"];

const CATEGORY_ICONS: Record<Category, keyof typeof Feather.glyphMap> = {
  Bowl: "circle",
  Vase: "box",
  Plate: "disc",
  Mug: "coffee",
  Sculpture: "star",
  Tile: "grid",
  Other: "package",
};

const CATEGORY_ZH: Record<Category, string> = {
  Bowl: "碗",
  Vase: "花瓶",
  Plate: "盘子",
  Mug: "马克杯",
  Sculpture: "雕塑",
  Tile: "瓷砖",
  Other: "其他",
};

interface CategoryCardProps {
  category: Category;
  products: Product[];
  onPress: () => void;
}

function CategoryCard({ category, products, onPress }: CategoryCardProps) {
  const colors = useColors();
  const { lang } = useLang();
  const total = products.length;
  const totalStock = products.reduce((s, p) => s + p.quantity, 0);
  const hasLow = products.some((p) => p.quantity > 0 && p.quantity <= p.lowStockThreshold);
  const hasOut = products.some((p) => p.quantity === 0);
  const previewImages = products.filter((p) => p.imageUri).slice(0, 3);
  const displayName = lang === "zh" ? CATEGORY_ZH[category] : category;

  const statusColor = hasOut ? colors.destructive : hasLow ? "#C47A2B" : "#4A7C59";
  const statusBg = hasOut ? "#FCE8E6" : hasLow ? "#FFF3CD" : "#E8F5E9";
  const statusLabel = hasOut
    ? lang === "zh" ? "缺货" : "Out"
    : hasLow
    ? lang === "zh" ? "不足" : "Low"
    : lang === "zh" ? "充足" : "OK";

  return (
    <TouchableOpacity
      style={[styles.catCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.72}
    >
      <View style={styles.catCardTop}>
        <View style={[styles.catIconBox, { backgroundColor: colors.muted }]}>
          <Feather name={CATEGORY_ICONS[category]} size={22} color={colors.primary} />
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      {previewImages.length > 0 && (
        <View style={styles.previewRow}>
          {previewImages.map((p) => (
            <Image
              key={p.id}
              source={{ uri: p.imageUri }}
              style={[styles.previewImg, { borderColor: colors.border }]}
              contentFit="cover"
              transition={150}
            />
          ))}
        </View>
      )}

      <Text style={[styles.catName, { color: colors.foreground }]}>{displayName}</Text>
      <Text style={[styles.catMeta, { color: colors.mutedForeground }]}>
        {total} {lang === "zh" ? "种" : total === 1 ? "item" : "items"} · {totalStock} {lang === "zh" ? "件库存" : "in stock"}
      </Text>

      <View style={[styles.catBar, { backgroundColor: colors.muted }]}>
        <View
          style={[
            styles.catBarFill,
            {
              backgroundColor: hasOut ? colors.destructive : hasLow ? "#C47A2B" : colors.primary,
              width: total > 0 ? `${Math.min(100, (totalStock / (total * 10)) * 100)}%` : "0%",
            },
          ]}
        />
      </View>

      <View style={styles.catCardArrow}>
        <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
      </View>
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
        {role === "SHOP" && !selectedCategory && !isSearching && (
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
          contentContainerStyle={[styles.catGrid, { paddingBottom: bottomPad + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          {CATEGORIES.filter((cat) => productsByCategory[cat].length > 0 || true).map((cat) => (
            <CategoryCard
              key={cat}
              category={cat}
              products={productsByCategory[cat]}
              onPress={() => setSelectedCategory(cat)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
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
  catGrid: {
    padding: 16,
    gap: 12,
  },
  catCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 10,
    position: "relative",
  },
  catCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  catIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  previewRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 2,
  },
  previewImg: {
    width: 52,
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
  },
  catName: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  catMeta: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: -4,
  },
  catBar: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    marginTop: 2,
  },
  catBarFill: {
    height: "100%",
    borderRadius: 2,
  },
  catCardArrow: {
    position: "absolute",
    right: 18,
    bottom: 18,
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
