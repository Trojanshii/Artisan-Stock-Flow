import { pgTable, text, integer, doublePrecision, timestamp } from "drizzle-orm/pg-core";

export const productsTable = pgTable("products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  costPrice: doublePrecision("cost_price").notNull().default(0),
  salePrice: doublePrecision("sale_price").notNull().default(0),
  quantity: integer("quantity").notNull().default(0),
  lowStockThreshold: integer("low_stock_threshold").notNull().default(3),
  imageUri: text("image_uri"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const salesTable = pgTable("sales", {
  id: text("id").primaryKey(),
  productId: text("product_id").notNull(),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  pricePerUnit: doublePrecision("price_per_unit").notNull(),
  total: doublePrecision("total").notNull(),
  customerName: text("customer_name").notNull().default(""),
  note: text("note").notNull().default(""),
  date: timestamp("date").notNull().defaultNow(),
});

export const historyTable = pgTable("history", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  description: text("description").notNull(),
  detail: text("detail").notNull(),
  date: timestamp("date").notNull().defaultNow(),
});

export type Product = typeof productsTable.$inferSelect;
export type Sale = typeof salesTable.$inferSelect;
export type HistoryEntry = typeof historyTable.$inferSelect;
