import { Router } from "express";
import { db, historyTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

router.get("/history", async (_req, res) => {
  const rows = await db.select().from(historyTable).orderBy(desc(historyTable.date)).limit(200);
  res.json(rows.map(toEntry));
});

router.post("/history", async (req, res) => {
  const body = req.body;
  const [row] = await db
    .insert(historyTable)
    .values({
      id: body.id,
      type: body.type,
      description: body.description,
      detail: body.detail,
      date: new Date(body.date),
    })
    .returning();
  res.status(201).json(toEntry(row));
});

function toEntry(row: typeof historyTable.$inferSelect) {
  return {
    ...row,
    date: row.date.toISOString(),
  };
}

export default router;
