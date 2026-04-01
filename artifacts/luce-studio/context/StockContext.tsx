import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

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

interface StockContextType {
  products: Product[];
  sales: Sale[];
  addProduct: (p: Omit<Product, "id" | "createdAt" | "updatedAt">) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (id: string, delta: number) => void;
  addSale: (s: Omit<Sale, "id" | "date">) => void;
  deleteSale: (id: string) => void;
  totalInventoryValue: number;
  totalRevenue: number;
  lowStockItems: Product[];
  recentSales: Sale[];
}

const StockContext = createContext<StockContextType | undefined>(undefined);

const PRODUCTS_KEY = "@luce_products";
const SALES_KEY = "@luce_sales";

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

export function StockProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [pRaw, sRaw] = await Promise.all([
          AsyncStorage.getItem(PRODUCTS_KEY),
          AsyncStorage.getItem(SALES_KEY),
        ]);
        const loadedProducts = pRaw ? JSON.parse(pRaw) : SEED_PRODUCTS;
        const loadedSales = sRaw ? JSON.parse(sRaw) : [];
        setProducts(loadedProducts);
        setSales(loadedSales);
        if (!pRaw) {
          await AsyncStorage.setItem(
            PRODUCTS_KEY,
            JSON.stringify(SEED_PRODUCTS)
          );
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

  const addProduct = useCallback(
    (data: Omit<Product, "id" | "createdAt" | "updatedAt">) => {
      const now = new Date().toISOString();
      const p: Product = { ...data, id: uid(), createdAt: now, updatedAt: now };
      saveProducts([...products, p]);
    },
    [products, saveProducts]
  );

  const updateProduct = useCallback(
    (id: string, updates: Partial<Product>) => {
      const updated = products.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      );
      saveProducts(updated);
    },
    [products, saveProducts]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      saveProducts(products.filter((p) => p.id !== id));
    },
    [products, saveProducts]
  );

  const adjustStock = useCallback(
    (id: string, delta: number) => {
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
    },
    [products, saveProducts]
  );

  const addSale = useCallback(
    (data: Omit<Sale, "id" | "date">) => {
      const s: Sale = {
        ...data,
        id: uid(),
        date: new Date().toISOString(),
      };
      saveSales([s, ...sales]);
      adjustStock(data.productId, -data.quantity);
    },
    [sales, saveSales, adjustStock]
  );

  const deleteSale = useCallback(
    (id: string) => {
      saveSales(sales.filter((s) => s.id !== id));
    },
    [sales, saveSales]
  );

  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.salePrice * p.quantity,
    0
  );

  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);

  const lowStockItems = products.filter(
    (p) => p.quantity <= p.lowStockThreshold
  );

  const recentSales = sales.slice(0, 10);

  if (!loaded) return null;

  return (
    <StockContext.Provider
      value={{
        products,
        sales,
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
