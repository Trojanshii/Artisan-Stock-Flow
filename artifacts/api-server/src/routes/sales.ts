import { Router } from "express";
import { db, salesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { desc } from "drizzle-orm";

const router = Router();

router.get("/sales", async (_req, res) => {
  const rows = await db.select().from(salesTable).orderBy(desc(salesTable.date));
  res.json(rows.map(toSale));
});

router.post("/sales", async (req, res) => {
  const body = req.body;
  const [row] = await db
    .insert(salesTable)
    .values({
      id: body.id,
      productId: body.productId,
      productName: body.productName,
      quantity: body.quantity,
      pricePerUnit: body.pricePerUnit,
      total: body.total,
      customerName: body.customerName ?? "",
      note: body.note ?? "",
      date: new Date(body.date),
    })
    .returning();
  res.status(201).json(toSale(row));
});

router.delete("/sales/:id", async (req, res) => {
  const { id } = req.params;
  await db.delete(salesTable).where(eq(salesTable.id, id));
  res.status(204).send();
});

function toSale(row: typeof salesTable.$inferSelect) {
  return {
    ...row,
    date: row.date.toISOString(),
  };
}

export default router;
