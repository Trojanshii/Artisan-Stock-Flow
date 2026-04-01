import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  sendLowStockNotification,
  sendOutOfStockNotification,
} from "@/utils/notifications";

export type Category =
  | "Bowl"
  | "Vase"
  | "Plate"
  | "Mug"
  | "Sculpture"
  | "Tile"
  | "Other";

export interface Product {
  id: string;
  name: string;
  category: Category;
  description: string;
  costPrice: number;
  salePrice: number;
  quantity: number;
  lowStockThreshold: number;
  imageUri?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Sale {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  pricePerUnit: number;
  total: number;
  customerName: string;
  note: string;
  date: string;
}

export type HistoryActionType =
  | "sale_added"
  | "sale_deleted"
  | "product_added"
  | "product_deleted"
  | "product_updated"
  | "stock_adjusted";

export interface HistoryEntry {
  id: string;
  type: HistoryActionType;
  description: string;
  detail: string;
  date: string;
}

interface StockContextType {
  products: Product[];
  sales: Sale[];
  history: HistoryEntry[];
  addProduct: (p: Omit<Product, "id" | "createdAt" | "updatedAt">) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (id: string, delta: number) => void;
  addSale: (s: Omit<Sale, "id" | "date">) => void;
  deleteSale: (id: string, productName: string) => void;
  totalInventoryValue: number;
  totalRevenue: number;
  lowStockItems: Product[];
  recentSales: Sale[];
}

const StockContext = createContext<StockContextType | undefined>(undefined);

const PRODUCTS_KEY = "@luce_products";
const SALES_KEY = "@luce_sales";
const HISTORY_KEY = "@luce_history";

function uid() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

const SEED_PRODUCTS: Product[] = [
  {
    id: uid(),
    name: "Terra Cotta Bowl",
    category: "Bowl",
    description: "Hand-thrown bowl with warm terracotta glaze",
    costPrice: 25,
    salePrice: 85,
    quantity: 8,
    lowStockThreshold: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    name: "Golden Raku Vase",
    category: "Vase",
    description: "Raku-fired vase with golden metallic finish",
    costPrice: 40,
    salePrice: 145,
    quantity: 4,
    lowStockThreshold: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    name: "Caramel Espresso Mug",
    category: "Mug",
    description: "Wheel-thrown espresso mug with caramel dip glaze",
    costPrice: 15,
    salePrice: 42,
    quantity: 2,
    lowStockThreshold: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    name: "Black Stoneware Plate",
    category: "Plate",
    description: "Dinner plate in deep black matte finish",
    costPrice: 30,
    salePrice: 95,
    quantity: 12,
    lowStockThreshold: 4,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: uid(),
    name: "Lunar Abstract Sculpture",
    category: "Sculpture",
    description: "Abstract sculptural piece, limited edition",
    costPrice: 80,
    salePrice: 320,
    quantity: 1,
    lowStockThreshold: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function checkAndNotify(product: Product, newQuantity: number) {
  if (newQuantity === 0) {
    sendOutOfStockNotification(product.name);
  } else if (
    newQuantity <= product.lowStockThreshold &&
    product.quantity > product.lowStockThreshold
  ) {
    sendLowStockNotification(product.name, newQuantity, product.lowStockThreshold);
  }
}

export function StockProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [pRaw, sRaw, hRaw] = await Promise.all([
          AsyncStorage.getItem(PRODUCTS_KEY),
          AsyncStorage.getItem(SALES_KEY),
          AsyncStorage.getItem(HISTORY_KEY),
        ]);
        const loadedProducts = pRaw ? JSON.parse(pRaw) : SEED_PRODUCTS;
        const loadedSales = sRaw ? JSON.parse(sRaw) : [];
        const loadedHistory = hRaw ? JSON.parse(hRaw) : [];
        setProducts(loadedProducts);
        setSales(loadedSales);
        setHistory(loadedHistory);
        if (!pRaw) {
          await AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(SEED_PRODUCTS));
        }
      } catch {}
      setLoaded(true);
    }
    load();
  }, []);

  const saveProducts = useCallback(async (p: Product[]) => {
    setProducts(p);
    await AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(p));
  }, []);

  const saveSales = useCallback(async (s: Sale[]) => {
    setSales(s);
    await AsyncStorage.setItem(SALES_KEY, JSON.stringify(s));
  }, []);

  const addHistoryEntry = useCallback(
    async (
      type: HistoryActionType,
      description: string,
      detail: string,
      currentHistory: HistoryEntry[]
    ) => {
      const entry: HistoryEntry = {
        id: uid(),
        type,
        description,
        detail,
        date: new Date().toISOString(),
      };
      const next = [entry, ...currentHistory].slice(0, 200);
      setHistory(next);
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    },
    []
  );

  const addProduct = useCallback(
    (data: Omit<Product, "id" | "createdAt" | "updatedAt">) => {
      const now = new Date().toISOString();
      const p: Product = { ...data, id: uid(), createdAt: now, updatedAt: now };
      saveProducts([...products, p]);
      addHistoryEntry(
        "product_added",
        data.name,
        `¥${data.salePrice.toFixed(2)} · ${data.quantity} pcs`,
        history
      );
    },
    [products, saveProducts, addHistoryEntry, history]
  );

  const updateProduct = useCallback(
    (id: string, updates: Partial<Product>) => {
      const updated = products.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      );
      saveProducts(updated);
      const target = products.find((p) => p.id === id);
      if (target) {
        addHistoryEntry("product_updated", target.name, "商品信息已更新", history);
      }
    },
    [products, saveProducts, addHistoryEntry, history]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const target = products.find((p) => p.id === id);
      saveProducts(products.filter((p) => p.id !== id));
      if (target) {
        addHistoryEntry(
          "product_deleted",
          target.name,
          `¥${target.salePrice.toFixed(2)} · ${target.quantity} pcs`,
          history
        );
      }
    },
    [products, saveProducts, addHistoryEntry, history]
  );

  const adjustStock = useCallback(
    (id: string, delta: number) => {
      const target = products.find((p) => p.id === id);
      const updated = products.map((p) =>
        p.id === id
          ? {
              ...p,
              quantity: Math.max(0, p.quantity + delta),
              updatedAt: new Date().toISOString(),
            }
          : p
      );
      saveProducts(updated);
      if (target && delta !== 0) {
        const newQty = Math.max(0, target.quantity + delta);
        const dir = delta > 0 ? `+${delta}` : `${delta}`;
        addHistoryEntry(
          "stock_adjusted",
          target.name,
          `${dir} → ${newQty} pcs`,
          history
        );
        checkAndNotify(target, newQty);
      }
    },
    [products, saveProducts, addHistoryEntry, history]
  );

  const addSale = useCallback(
    (data: Omit<Sale, "id" | "date">) => {
      const s: Sale = { ...data, id: uid(), date: new Date().toISOString() };
      const nextSales = [s, ...sales];
      saveSales(nextSales);

      const target = products.find((p) => p.id === data.productId);
      const updatedProducts = products.map((p) =>
        p.id === data.productId
          ? {
              ...p,
              quantity: Math.max(0, p.quantity - data.quantity),
              updatedAt: new Date().toISOString(),
            }
          : p
      );
      saveProducts(updatedProducts);

      if (target) {
        const newQty = Math.max(0, target.quantity - data.quantity);
        checkAndNotify(target, newQty);
      }

      addHistoryEntry(
        "sale_added",
        data.productName,
        `${data.quantity}x · ¥${data.total.toFixed(2)}${data.customerName ? ` · ${data.customerName}` : ""}`,
        history
      );
    },
    [sales, saveSales, products, saveProducts, addHistoryEntry, history]
  );

  const deleteSale = useCallback(
    (id: string, productName: string) => {
      const sale = sales.find((s) => s.id === id);
      saveSales(sales.filter((s) => s.id !== id));
      if (sale) {
        addHistoryEntry(
          "sale_deleted",
          productName,
          `${sale.quantity}x · ¥${sale.total.toFixed(2)}`,
          history
        );
      }
    },
    [sales, saveSales, addHistoryEntry, history]
  );

  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.salePrice * p.quantity,
    0
  );
  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
  const lowStockItems = products.filter((p) => p.quantity <= p.lowStockThreshold);
  const recentSales = sales.slice(0, 10);

  if (!loaded) return null;

  return (
    <StockContext.Provider
      value={{
        products,
        sales,
        history,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        addSale,
        deleteSale,
        totalInventoryValue,
        totalRevenue,
        lowStockItems,
        recentSales,
      }}
    >
      {children}
    </StockContext.Provider>
  );
}

export function useStock() {
  const ctx = useContext(StockContext);
  if (!ctx) throw new Error("useStock must be used within StockProvider");
  return ctx;
}
