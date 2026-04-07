import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  products: "luce:products",
  sales: "luce:sales",
  history: "luce:history",
};

async function load<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

async function save<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export const api = {
  getProducts: () => load<any>(KEYS.products),

  createProduct: async (body: any) => {
    const items = await load<any>(KEYS.products);
    items.push(body);
    await save(KEYS.products, items);
    return body;
  },

  updateProduct: async (id: string, body: any) => {
    const items = await load<any>(KEYS.products);
    const idx = items.findIndex((p: any) => p.id === id);
    if (idx !== -1) {
      items[idx] = { ...items[idx], ...body };
      await save(KEYS.products, items);
      return items[idx];
    }
    return null;
  },

  deleteProduct: async (id: string) => {
    const items = await load<any>(KEYS.products);
    await save(KEYS.products, items.filter((p: any) => p.id !== id));
  },

  adjustStock: async (id: string, delta: number) => {
    const items = await load<any>(KEYS.products);
    const idx = items.findIndex((p: any) => p.id === id);
    if (idx !== -1) {
      items[idx] = {
        ...items[idx],
        quantity: Math.max(0, items[idx].quantity + delta),
        updatedAt: new Date().toISOString(),
      };
      await save(KEYS.products, items);
      return items[idx];
    }
    return null;
  },

  getSales: async () => {
    const items = await load<any>(KEYS.sales);
    return items.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  createSale: async (body: any) => {
    const items = await load<any>(KEYS.sales);
    items.push(body);
    await save(KEYS.sales, items);
    return body;
  },

  deleteSale: async (id: string) => {
    const items = await load<any>(KEYS.sales);
    await save(KEYS.sales, items.filter((s: any) => s.id !== id));
  },

  getHistory: async () => {
    const items = await load<any>(KEYS.history);
    return items.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 200);
  },

  createHistory: async (body: any) => {
    const items = await load<any>(KEYS.history);
    items.push(body);
    await save(KEYS.history, items);
    return body;
  },
};
