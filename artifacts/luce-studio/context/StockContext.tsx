import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "@/utils/api";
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
  addProduct: (p: Omit<Product, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  adjustStock: (id: string, delta: number) => Promise<void>;
  addSale: (s: Omit<Sale, "id" | "date">) => Promise<void>;
  deleteSale: (id: string, productName: string) => Promise<void>;
  totalInventoryValue: number;
  totalRevenue: number;
  lowStockItems: Product[];
  recentSales: Sale[];
  refreshAll: () => Promise<void>;
}

const StockContext = createContext<StockContextType | undefined>(undefined);

function uid() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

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

const SEED_PRODUCTS: Omit<Product, "id" | "createdAt" | "updatedAt">[] = [
  {
    name: "Terra Cotta Bowl",
    category: "Bowl",
    description: "Hand-thrown bowl with warm terracotta glaze",
    costPrice: 25,
    salePrice: 85,
    quantity: 8,
    lowStockThreshold: 3,
  },
  {
    name: "Golden Raku Vase",
    category: "Vase",
    description: "Raku-fired vase with golden metallic finish",
    costPrice: 40,
    salePrice: 145,
    quantity: 4,
    lowStockThreshold: 2,
  },
  {
    name: "Caramel Espresso Mug",
    category: "Mug",
    description: "Wheel-thrown espresso mug with caramel dip glaze",
    costPrice: 15,
    salePrice: 42,
    quantity: 2,
    lowStockThreshold: 3,
  },
  {
    name: "Black Stoneware Plate",
    category: "Plate",
    description: "Dinner plate in deep black matte finish",
    costPrice: 30,
    salePrice: 95,
    quantity: 12,
    lowStockThreshold: 4,
  },
  {
    name: "Lunar Abstract Sculpture",
    category: "Sculpture",
    description: "Abstract sculptural piece, limited edition",
    costPrice: 80,
    salePrice: 320,
    quantity: 1,
    lowStockThreshold: 1,
  },
];

export function StockProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refreshAll = useCallback(async () => {
    const [p, s, h] = await Promise.all([
      api.getProducts(),
      api.getSales(),
      api.getHistory(),
    ]);
    setProducts(p as Product[]);
    setSales(s as Sale[]);
    setHistory(h as HistoryEntry[]);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const p = await api.getProducts();
        if ((p as Product[]).length === 0) {
          const now = new Date().toISOString();
          await Promise.all(
            SEED_PRODUCTS.map((sp) =>
              api.createProduct({
                id: uid(),
                ...sp,
                createdAt: now,
                updatedAt: now,
              })
            )
          );
          await refreshAll();
        } else {
          const [s, h] = await Promise.all([api.getSales(), api.getHistory()]);
          setProducts(p as Product[]);
          setSales(s as Sale[]);
          setHistory(h as HistoryEntry[]);
        }
      } catch (e) {
        console.error("Failed to load data from API", e);
      }
      setLoaded(true);
    }
    init();
  }, [refreshAll]);

  const addHistoryEntry = useCallback(
    async (type: HistoryActionType, description: string, detail: string) => {
      const entry: HistoryEntry = {
        id: uid(),
        type,
        description,
        detail,
        date: new Date().toISOString(),
      };
      await api.createHistory(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 200));
    },
    []
  );

  const addProduct = useCallback(
    async (data: Omit<Product, "id" | "createdAt" | "updatedAt">) => {
      const now = new Date().toISOString();
      const p: Product = { ...data, id: uid(), createdAt: now, updatedAt: now };
      await api.createProduct(p);
      setProducts((prev) => [...prev, p]);
      await addHistoryEntry(
        "product_added",
        data.name,
        `¥${data.salePrice.toFixed(2)} · ${data.quantity} pcs`
      );
    },
    [addHistoryEntry]
  );

  const updateProduct = useCallback(
    async (id: string, updates: Partial<Product>) => {
      const now = new Date().toISOString();
      const merged = { ...updates, updatedAt: now };
      await api.updateProduct(id, merged);
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...merged } : p))
      );
      const target = products.find((p) => p.id === id);
      if (target) {
        await addHistoryEntry("product_updated", target.name, "Product info updated");
      }
    },
    [products, addHistoryEntry]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      const target = products.find((p) => p.id === id);
      await api.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      if (target) {
        await addHistoryEntry(
          "product_deleted",
          target.name,
          `¥${target.salePrice.toFixed(2)} · ${target.quantity} pcs`
        );
      }
    },
    [products, addHistoryEntry]
  );

  const adjustStock = useCallback(
    async (id: string, delta: number) => {
      const target = products.find((p) => p.id === id);
      const updated = await api.adjustStock(id, delta) as Product;
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, quantity: updated.quantity } : p))
      );
      if (target && delta !== 0) {
        const newQty = updated.quantity;
        const dir = delta > 0 ? `+${delta}` : `${delta}`;
        await addHistoryEntry(
          "stock_adjusted",
          target.name,
          `${dir} → ${newQty} pcs`
        );
        checkAndNotify(target, newQty);
      }
    },
    [products, addHistoryEntry]
  );

  const addSale = useCallback(
    async (data: Omit<Sale, "id" | "date">) => {
      const s: Sale = { ...data, id: uid(), date: new Date().toISOString() };
      await api.createSale(s);
      setSales((prev) => [s, ...prev]);

      const target = products.find((p) => p.id === data.productId);
      const newQty = target ? Math.max(0, target.quantity - data.quantity) : 0;
      await api.adjustStock(data.productId, -data.quantity);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === data.productId
            ? { ...p, quantity: newQty, updatedAt: new Date().toISOString() }
            : p
        )
      );

      if (target) {
        checkAndNotify(target, newQty);
      }

      await addHistoryEntry(
        "sale_added",
        data.productName,
        `${data.quantity}x · ¥${data.total.toFixed(2)}${data.customerName ? ` · ${data.customerName}` : ""}`
      );
    },
    [products, addHistoryEntry]
  );

  const deleteSale = useCallback(
    async (id: string, productName: string) => {
      const sale = sales.find((s) => s.id === id);
      await api.deleteSale(id);
      setSales((prev) => prev.filter((s) => s.id !== id));
      if (sale) {
        await addHistoryEntry(
          "sale_deleted",
          productName,
          `${sale.quantity}x · ¥${sale.total.toFixed(2)}`
        );
      }
    },
    [sales, addHistoryEntry]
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
        refreshAll,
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
