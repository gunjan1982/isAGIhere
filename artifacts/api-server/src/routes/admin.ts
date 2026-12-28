import { Router, type IRouter } from "express";
import { createClerkClient, getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { communitiesTable, feedItemsTable, pageViewsTable, peopleTable, sourcesTable } from "@workspace/db/schema";
import { gte, sql, count, desc, eq } from "drizzle-orm";
import { refreshFeeds, getLastRefreshedAt } from "../lib/rss-fetcher";
import { fetchInterviewerChannels, fetchPersonInterviews } from "../lib/youtube-fetcher";
import { generateMissingSummaries } from "../lib/interview-summarizer";

const router: IRouter = Router();

function clerk() {
  return createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
}

const ADMIN_EMAIL = "gunjan1982@gmail.com";

const SOURCE_TYPES = new Set(["newsletter", "podcast", "blog", "news_site", "youtube"]);
const COMMUNITY_PLATFORMS = new Set(["reddit", "discord", "x", "community"]);
const PERSON_CATEGORIES = new Set(["godfathers", "lab_ceos", "hardware", "builders", "vibe_coders"]);

function optionalText(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function optionalBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function requireText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

// Returns the userId if auth is valid AND the user's email matches the admin email
async function requireOwner(req: any, res: any): Promise<string | null> {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "SIGN_IN_REQUIRED" });
    return null;
  }
  try {
    const user = await clerk().users.getUser(auth.userId);
    const emails = user.emailAddresses.map(e => e.emailAddress.toLowerCase());
    if (!emails.includes(ADMIN_EMAIL.toLowerCase())) {
      res.status(403).json({ error: "OWNER_ONLY" });
      return null;
    }
  } catch (e) {
    console.error("Failed to verify admin email", e);
    res.status(403).json({ error: "OWNER_ONLY" });
    return null;
  }
  return auth.userId;
}

// GET /api/admin/overview — combined user + traffic summary (owner only)
router.get("/admin/overview", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  try {
    const now = new Date();
    const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);
    const start7  = new Date(now.getTime() - 7  * 86400000);
    const start30 = new Date(now.getTime() - 30 * 86400000);

    const [usersRes, todayViews, week7Views, month30Views, totalViews] = await Promise.all([
      clerk().users.getUserList({ limit: 500, orderBy: "-created_at" }),
      db.select({ count: count() }).from(pageViewsTable).where(gte(pageViewsTable.createdAt, startOfToday)),
      db.select({ count: count() }).from(pageViewsTable).where(gte(pageViewsTable.createdAt, start7)),
      db.select({ count: count() }).from(pageViewsTable).where(gte(pageViewsTable.createdAt, start30)),
      db.select({ count: count() }).from(pageViewsTable),
    ]);

    const users = usersRes.data;
    const newLast7  = users.filter(u => u.createdAt > start7.getTime()).length;
    const newLast30 = users.filter(u => u.createdAt > start30.getTime()).length;

    res.json({
      totalUsers:    users.length,
      newLast7Days:  newLast7,
      newLast30Days: newLast30,
      viewsToday:    todayViews[0]?.count ?? 0,
      viewsLast7:    week7Views[0]?.count ?? 0,
      viewsLast30:   month30Views[0]?.count ?? 0,
      viewsTotal:    totalViews[0]?.count ?? 0,
    });
  } catch (e) {
    console.error("admin/overview error", e);
    res.status(500).json({ error: "Failed to fetch overview" });
  }
});

// GET /api/admin/users — full user list from Clerk (owner only)
router.get("/admin/users", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  try {
    const limit  = Math.min(Number(req.query.limit  ?? 50), 200);
    const offset = Number(req.query.offset ?? 0);

    const result = await clerk().users.getUserList({
      limit, offset, orderBy: "-created_at",
    });

    const users = result.data.map(u => ({
      id:           u.id,
      email:        u.emailAddresses?.[0]?.emailAddress ?? null,
      firstName:    u.firstName,
      lastName:     u.lastName,
      imageUrl:     u.imageUrl,
      username:     u.username,
      createdAt:    u.createdAt,
      lastSignInAt: u.lastSignInAt,
    }));

    res.json({ users, total: result.totalCount });
  } catch (e) {
    console.error("admin/users error", e);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// GET /api/admin/pages — top pages + daily chart (owner only)
router.get("/admin/pages", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  try {
    const start7  = new Date(Date.now() - 7  * 86400000);
    const start30 = new Date(Date.now() - 30 * 86400000);

    const [allTime, last7, daily] = await Promise.all([
      db.select({ path: pageViewsTable.path, views: count() })
        .from(pageViewsTable)
        .groupBy(pageViewsTable.path)
        .orderBy(desc(count()))
        .limit(15),

      db.select({ path: pageViewsTable.path, views: count() })
        .from(pageViewsTable)
        .where(gte(pageViewsTable.createdAt, start7))
        .groupBy(pageViewsTable.path)
        .orderBy(desc(count()))
        .limit(15),

      db.execute(sql`
        SELECT DATE(created_at) AS day, COUNT(*) AS views, COUNT(DISTINCT session_id) AS sessions
        FROM page_views
        WHERE created_at >= ${start30}
        GROUP BY DATE(created_at)
        ORDER BY day ASC
      `),
    ]);

    res.json({ allTime, last7, daily: daily.rows });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch pages" });
  }
});

// GET /api/admin/content — content ops snapshot (owner only)
router.get("/admin/content", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  try {
    const [people, sources, communities, [{ feedCount }], recentFeed] = await Promise.all([
      db.select().from(peopleTable).orderBy(peopleTable.name),
      db.select().from(sourcesTable).orderBy(sourcesTable.name),
      db.select().from(communitiesTable).orderBy(communitiesTable.name),
      db.select({ feedCount: count() }).from(feedItemsTable),
      db
        .select({
          id: feedItemsTable.id,
          title: feedItemsTable.title,
          sourceName: feedItemsTable.sourceName,
          publishedAt: feedItemsTable.publishedAt,
        })
        .from(feedItemsTable)
        .orderBy(desc(feedItemsTable.publishedAt), desc(feedItemsTable.fetchedAt))
        .limit(5),
    ]);

    res.json({
      counts: {
        people: people.length,
        sources: sources.length,
        communities: communities.length,
        feedItems: Number(feedCount),
      },
      lastRefreshedAt: getLastRefreshedAt()?.toISOString() ?? null,
      people,
      sources,
      communities,
      recentFeed: recentFeed.map((item) => ({
        ...item,
        publishedAt: item.publishedAt ? item.publishedAt.toISOString() : null,
      })),
    });
  } catch (e) {
    console.error("admin/content error", e);
    res.status(500).json({ error: "Failed to fetch content ops data" });
  }
});

// POST /api/admin/feed/refresh — owner-only feed refresh trigger
router.post("/admin/feed/refresh", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  try {
    const fetched = await refreshFeeds();
    res.json({
      fetched,
      lastRefreshedAt: getLastRefreshedAt()?.toISOString() ?? null,
      message: `Fetched ${fetched} new items`,
    });
  } catch (e) {
    console.error("admin/feed/refresh error", e);
    res.status(500).json({ error: "Failed to refresh feeds" });
  }
});

// POST /api/admin/interviews/refresh — owner-only YouTube interview refresh trigger
router.post("/admin/interviews/refresh", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  try {
    const [fetchedPeople, fetchedChannels] = await Promise.all([
      fetchPersonInterviews(),
      fetchInterviewerChannels(),
    ]);
    const summarized = await generateMissingSummaries(10);
    res.json({ fetchedPeople, fetchedChannels, summarized });
  } catch (e) {
    console.error("admin/interviews/refresh error", e);
    res.status(500).json({ error: "Failed to refresh interviews" });
  }
});

router.post("/admin/sources", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  try {
    const name = requireText(req.body?.name);
    const type = requireText(req.body?.type);
    if (!name || !type || !SOURCE_TYPES.has(type)) {
      res.status(400).json({ error: "INVALID_SOURCE" });
      return;
    }

    const [source] = await db
      .insert(sourcesTable)
      .values({
        name,
        type,
        description: optionalText(req.body?.description) ?? null,
        audience: optionalText(req.body?.audience) ?? null,
        frequency: optionalText(req.body?.frequency) ?? null,
        url: optionalText(req.body?.url) ?? null,
        subscriberCount: optionalText(req.body?.subscriberCount) ?? null,
        host: optionalText(req.body?.host) ?? null,
        bestFor: optionalText(req.body?.bestFor) ?? null,
        isHighSignal: optionalBoolean(req.body?.isHighSignal) ?? false,
        youtubeChannelId: optionalText(req.body?.youtubeChannelId) ?? null,
        isInterviewChannel: optionalBoolean(req.body?.isInterviewChannel) ?? false,
        featuredPeopleIds: optionalText(req.body?.featuredPeopleIds) ?? null,
      })
      .returning();

    res.status(201).json(source);
  } catch (e) {
    console.error("admin/sources create error", e);
    res.status(500).json({ error: "Failed to create source" });
  }
});

router.patch("/admin/sources/:id", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "INVALID_ID" });
    return;
  }

  const patch: Partial<typeof sourcesTable.$inferInsert> = {};
  const textFields = ["name", "description", "audience", "frequency", "url", "subscriberCount", "host", "bestFor", "youtubeChannelId", "featuredPeopleIds"] as const;
  for (const field of textFields) {
    const value = optionalText(req.body?.[field]);
    if (value !== undefined) Object.assign(patch, { [field]: value });
  }
  const type = optionalText(req.body?.type);
  if (type !== undefined) {
    if (!type || !SOURCE_TYPES.has(type)) {
      res.status(400).json({ error: "INVALID_SOURCE_TYPE" });
      return;
    }
    patch.type = type;
  }
  const isHighSignal = optionalBoolean(req.body?.isHighSignal);
  if (isHighSignal !== undefined) patch.isHighSignal = isHighSignal;
  const isInterviewChannel = optionalBoolean(req.body?.isInterviewChannel);
  if (isInterviewChannel !== undefined) patch.isInterviewChannel = isInterviewChannel;

  if (Object.keys(patch).length === 0) {
    res.status(400).json({ error: "EMPTY_PATCH" });
    return;
  }

  const [source] = await db.update(sourcesTable).set(patch).where(eq(sourcesTable.id, id)).returning();
  if (!source) {
    res.status(404).json({ error: "SOURCE_NOT_FOUND" });
    return;
  }
  res.json(source);
});

router.post("/admin/communities", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  try {
    const name = requireText(req.body?.name);
    const platform = requireText(req.body?.platform);
    if (!name || !platform || !COMMUNITY_PLATFORMS.has(platform)) {
      res.status(400).json({ error: "INVALID_COMMUNITY" });
      return;
    }

    const [community] = await db
      .insert(communitiesTable)
      .values({
        name,
        platform,
        memberCount: optionalText(req.body?.memberCount) ?? null,
        description: optionalText(req.body?.description) ?? null,
        url: optionalText(req.body?.url) ?? null,
        bestFor: optionalText(req.body?.bestFor) ?? null,
      })
      .returning();

    res.status(201).json(community);
  } catch (e) {
    console.error("admin/communities create error", e);
    res.status(500).json({ error: "Failed to create community" });
  }
});

router.patch("/admin/communities/:id", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "INVALID_ID" });
    return;
  }

  const patch: Partial<typeof communitiesTable.$inferInsert> = {};
  const textFields = ["name", "memberCount", "description", "url", "bestFor"] as const;
  for (const field of textFields) {
    const value = optionalText(req.body?.[field]);
    if (value !== undefined) Object.assign(patch, { [field]: value });
  }
  const platform = optionalText(req.body?.platform);
  if (platform !== undefined) {
    if (!platform || !COMMUNITY_PLATFORMS.has(platform)) {
      res.status(400).json({ error: "INVALID_PLATFORM" });
      return;
    }
    patch.platform = platform;
  }

  if (Object.keys(patch).length === 0) {
    res.status(400).json({ error: "EMPTY_PATCH" });
    return;
  }

  const [community] = await db.update(communitiesTable).set(patch).where(eq(communitiesTable.id, id)).returning();
  if (!community) {
    res.status(404).json({ error: "COMMUNITY_NOT_FOUND" });
    return;
  }
  res.json(community);
});

router.patch("/admin/people/:id", async (req, res) => {
  if (!await requireOwner(req, res)) return;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "INVALID_ID" });
    return;
  }

  const patch: Partial<typeof peopleTable.$inferInsert> = {};
  const textFields = ["name", "role", "organization", "bio", "stance", "twitterHandle", "twitterFollowers", "primaryPlatform", "bestFor", "imageUrl", "youtubeChannelId", "youtubeHandle"] as const;
  for (const field of textFields) {
    const value = optionalText(req.body?.[field]);
    if (value !== undefined) Object.assign(patch, { [field]: value });
  }
  const category = optionalText(req.body?.category);
  if (category !== undefined) {
    if (!category || !PERSON_CATEGORIES.has(category)) {
      res.status(400).json({ error: "INVALID_CATEGORY" });
      return;
    }
    patch.category = category;
  }
  const isSpotlight = optionalBoolean(req.body?.isSpotlight);
  if (isSpotlight !== undefined) patch.isSpotlight = isSpotlight;

  if (Object.keys(patch).length === 0) {
    res.status(400).json({ error: "EMPTY_PATCH" });
    return;
  }

  const [person] = await db.update(peopleTable).set(patch).where(eq(peopleTable.id, id)).returning();
  if (!person) {
    res.status(404).json({ error: "PERSON_NOT_FOUND" });
    return;
  }
  res.json(person);
});

export default router;
