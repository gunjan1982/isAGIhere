import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { feedItemsTable, peopleTable } from "@workspace/db/schema";
import { eq, desc, count, isNull, isNotNull, sql, SQL } from "drizzle-orm";
import { GetFeedQueryParams } from "@workspace/api-zod";
import { refreshFeeds, getLastRefreshedAt } from "../lib/rss-fetcher";
import { verifyScheduler } from "../middlewares/verifyScheduler";

const router: IRouter = Router();

// Undated items sort by when we fetched them; Postgres would otherwise put NULL dates first.
const newestFirst = desc(sql`coalesce(${feedItemsTable.publishedAt}, ${feedItemsTable.fetchedAt})`);

router.get("/feed", async (req, res) => {
  const parsed = GetFeedQueryParams.safeParse(req.query);
  const limit = Math.min(parsed.success && parsed.data.limit ? parsed.data.limit : 30, 100);
  const offset = parsed.success && parsed.data.offset ? parsed.data.offset : 0;
  const personId = parsed.success && parsed.data.personId ? parsed.data.personId : undefined;
  const feedFilter = req.query.filter as string | undefined;

  let where: SQL | undefined;
  if (personId) {
    where = eq(feedItemsTable.personId, personId);
  } else if (feedFilter === "people") {
    where = isNotNull(feedItemsTable.personId);
  } else if (feedFilter === "sources") {
    where = isNull(feedItemsTable.personId);
  }

  const [items, [{ value: total }]] = await Promise.all([
    db
      .select({
        id: feedItemsTable.id,
        personId: feedItemsTable.personId,
        personName: peopleTable.name,
        personCategory: peopleTable.category,
        title: feedItemsTable.title,
        url: feedItemsTable.url,
        description: feedItemsTable.description,
        sourceName: feedItemsTable.sourceName,
        sourceUrl: feedItemsTable.sourceUrl,
        imageUrl: feedItemsTable.imageUrl,
        publishedAt: feedItemsTable.publishedAt,
        type: feedItemsTable.type,
      })
      .from(feedItemsTable)
      .leftJoin(peopleTable, eq(feedItemsTable.personId, peopleTable.id))
      .where(where)
      .orderBy(newestFirst, desc(feedItemsTable.id))
      .limit(limit)
      .offset(offset),
    db
      .select({ value: count() })
      .from(feedItemsTable)
      .where(where),
  ]);

  const mapped = items.map((item) => ({
    ...item,
    publishedAt: item.publishedAt ? item.publishedAt.toISOString() : null,
  }));

  res.json({ items: mapped, total: Number(total), hasMore: offset + limit < Number(total) });
});

router.get("/people/:id/feed", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const limit = Math.min(Number(req.query.limit) || 20, 50);

  const items = await db
    .select({
      id: feedItemsTable.id,
      personId: feedItemsTable.personId,
      personName: peopleTable.name,
      personCategory: peopleTable.category,
      title: feedItemsTable.title,
      url: feedItemsTable.url,
      description: feedItemsTable.description,
      sourceName: feedItemsTable.sourceName,
      sourceUrl: feedItemsTable.sourceUrl,
      imageUrl: feedItemsTable.imageUrl,
      publishedAt: feedItemsTable.publishedAt,
      type: feedItemsTable.type,
    })
    .from(feedItemsTable)
    .leftJoin(peopleTable, eq(feedItemsTable.personId, peopleTable.id))
    .where(eq(feedItemsTable.personId, id))
    .orderBy(newestFirst, desc(feedItemsTable.id))
    .limit(limit);

  res.json(items.map((item) => ({
    ...item,
    publishedAt: item.publishedAt ? item.publishedAt.toISOString() : null,
  })));
});

router.get("/feed/status", async (_req, res) => {
  let last = getLastRefreshedAt();
  if (!last) {
    // Fresh instance: fall back to the newest story we stored.
    const [row] = await db.select({ at: feedItemsTable.fetchedAt }).from(feedItemsTable).orderBy(desc(feedItemsTable.id)).limit(1);
    last = row?.at ?? null;
  }
  res.json({ lastRefreshedAt: last ? last.toISOString() : null, refreshIntervalMs: 15 * 60 * 1000 });
});

router.post("/feed/refresh", verifyScheduler, async (_req, res) => {
  const fetched = await refreshFeeds();
  res.json({ fetched, message: `Fetched ${fetched} new items` });
});

export default router;
