const DOMAIN = process.env.EXPO_PUBLIC_DOMAIN;
export const API_BASE = DOMAIN ? `https://${DOMAIN}/api` : "http://localhost:8080/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return undefined as T;
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getProducts: () => request<any[]>("/products"),
  createProduct: (body: any) => request<any>("/products", { method: "POST", body: JSON.stringify(body) }),
  updateProduct: (id: string, body: any) => request<any>(`/products/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteProduct: (id: string) => request<void>(`/products/${id}`, { method: "DELETE" }),
  adjustStock: (id: string, delta: number) => request<any>(`/products/${id}/adjust`, { method: "POST", body: JSON.stringify({ delta }) }),

  getSales: () => request<any[]>("/sales"),
  createSale: (body: any) => request<any>("/sales", { method: "POST", body: JSON.stringify(body) }),
  deleteSale: (id: string) => request<void>(`/sales/${id}`, { method: "DELETE" }),

  getHistory: () => request<any[]>("/history"),
  createHistory: (body: any) => request<any>("/history", { method: "POST", body: JSON.stringify(body) }),
};
