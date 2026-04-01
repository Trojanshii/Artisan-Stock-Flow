import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/products", async (_req, res) => {
  const rows = await db.select().from(productsTable).orderBy(productsTable.createdAt);
  res.json(rows.map(toProduct));
});

router.post("/products", async (req, res) => {
  const body = req.body;
  const [row] = await db
    .insert(productsTable)
    .values({
      id: body.id,
      name: body.name,
      category: body.category,
      description: body.description ?? "",
      costPrice: body.costPrice ?? 0,
      salePrice: body.salePrice ?? 0,
      quantity: body.quantity ?? 0,
      lowStockThreshold: body.lowStockThreshold ?? 3,
      imageUri: body.imageUri ?? null,
      createdAt: new Date(body.createdAt),
      updatedAt: new Date(body.updatedAt),
    })
    .returning();
  res.status(201).json(toProduct(row));
});

router.put("/products/:id", async (req, res) => {
  const { id } = req.params;
  const body = req.body;
  const [row] = await db
    .update(productsTable)
    .set({
      name: body.name,
      category: body.category,
      description: body.description,
      costPrice: body.costPrice,
      salePrice: body.salePrice,
      quantity: body.quantity,
      lowStockThreshold: body.lowStockThreshold,
      imageUri: body.imageUri ?? null,
      updatedAt: new Date(body.updatedAt ?? new Date()),
    })
    .where(eq(productsTable.id, id))
    .returning();
  if (!row) return res.status(404).json({ error: "Not found" });
  res.json(toProduct(row));
});

router.delete("/products/:id", async (req, res) => {
  const { id } = req.params;
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.status(204).send();
});

router.post("/products/:id/adjust", async (req, res) => {
  const { id } = req.params;
  const { delta } = req.body as { delta: number };
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!product) return res.status(404).json({ error: "Not found" });
  const newQty = Math.max(0, (product.quantity ?? 0) + delta);
  const [row] = await db
    .update(productsTable)
    .set({ quantity: newQty, updatedAt: new Date() })
    .where(eq(productsTable.id, id))
    .returning();
  res.json(toProduct(row));
});

function toProduct(row: typeof productsTable.$inferSelect) {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export default router;
