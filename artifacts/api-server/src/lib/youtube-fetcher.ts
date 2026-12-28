import Parser from "rss-parser";
import { db } from "@workspace/db";
import { interviewsTable, peopleTable, sourcesTable } from "@workspace/db/schema";
import { isNotNull, eq, and } from "drizzle-orm";
import { logger } from "./logger";

type YouTubeItem = Parser.Item & { mediaGroup?: { "media:description"?: string[] } };

const parser = new Parser<Record<string, never>, YouTubeItem>({
  timeout: 10000,
  customFields: { item: [["media:group", "mediaGroup"]] },
});

// YouTube puts the video description in media:group, not in the standard content fields.
function videoDescription(item: YouTubeItem): string {
  return item.mediaGroup?.["media:description"]?.[0] ?? "";
}

// YouTube's feed endpoint intermittently returns 5xx for valid channels.
async function fetchChannel(rssUrl: string): Promise<YouTubeItem[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return (await parser.parseURL(rssUrl)).items ?? [];
    } catch (err) {
      if (attempt === 3 || /Status code 4\d\d/.test(String(err))) throw err;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }
}

const YT_CHANNEL_RSS = (channelId: string) =>
  `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;

function extractVideoId(url: string): string | null {
  const match = url.match(/(?:v=|youtu\.be\/|\/embed\/)([a-zA-Z0-9_-]{11})/);
  return match?.[1] ?? null;
}

const INTERVIEW_KEYWORDS = [
  "interview", "conversation with", "talks with", "speaks with",
  "podcast", "fireside", "chat with", "sits down", "q&a",
  "in conversation", "full conversation", "full episode",
];

const AI_RELEVANCE_KEYWORDS = [
  " ai ", " ai,", " ai:", " ai.", "agi", "artificial intelligence",
  "artificial general intelligence", "machine learning", "deep learning",
  "llm", "llms", "language model", "large language model", "foundation model",
  "frontier model", "openai", "anthropic", "deepmind", "google deepmind",
  "nvidia", "gpu", "agent", "agents", "alignment", "superintelligence",
  "safety", "scaling laws", "transformer", "robotics", "claude", "chatgpt",
  "gemini", "gpt", "model release",
];

const NON_PRIMARY_KEYWORDS = [
  "clip", "clips", "highlight", "highlights", "#shorts", "shorts",
  "reaction", "reacts", "reacting", "breakdown", "explained", "explains",
  "summary", "summarized", "recap", "review", "analysis", "takeaways",
  "what we learned", "responds to", "response to", "about the interview",
  "interview about", "watch party",
];

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
}

function isShortsUrl(url: string): boolean {
  return url.includes("/shorts/");
}

// Uses the title only: full descriptions mention "clips", "review" etc. and would reject real interviews.
function isPrimaryInterviewLike(title: string, videoUrl: string, matchedTrackedPerson: boolean): boolean {
  if (isShortsUrl(videoUrl)) return false;
  const text = title.toLowerCase();
  const normalized = normalize(title);
  if (NON_PRIMARY_KEYWORDS.some((kw) => text.includes(kw))) return false;

  const hasInterviewShape =
    INTERVIEW_KEYWORDS.some((kw) => text.includes(kw)) ||
    /\|\s*[^|]+podcast\s*#?\d*/i.test(title) ||
    /\bwith\s+[A-Z][\w.'-]+/.test(title) ||
    /\s[-–—]\s[A-Z][\w.'-]+/.test(title);

  if (!hasInterviewShape) return false;

  const isRelevantToAI =
    matchedTrackedPerson ||
    AI_RELEVANCE_KEYWORDS.some((kw) => normalized.includes(kw));

  return isRelevantToAI;
}

function tokenAliases(name: string): string[] {
  const aliases = new Set<string>([name.toLowerCase()]);
  const parenMatch = name.match(/\(([^)]+)\)/);
  if (parenMatch?.[1]) aliases.add(parenMatch[1].toLowerCase());
  aliases.add(name.replace(/\s*\([^)]*\)/g, "").toLowerCase());
  return [...aliases].filter((alias) => alias.length >= 4);
}

function matchTrackedPerson(title: string, people: Array<{ id: number; name: string }>, channelHostName?: string): number | null {
  const titleLower = title.toLowerCase();
  const hostLower = channelHostName?.toLowerCase();
  for (const person of people) {
    if (hostLower && tokenAliases(person.name).includes(hostLower)) continue;
    if (tokenAliases(person.name).some((alias) => titleLower.includes(alias))) {
      return person.id;
    }
  }
  return null;
}

export async function fetchPersonInterviews(): Promise<number> {
  const [people, interviewSources] = await Promise.all([
    db
      .select({ id: peopleTable.id, name: peopleTable.name, youtubeChannelId: peopleTable.youtubeChannelId })
      .from(peopleTable)
      .where(isNotNull(peopleTable.youtubeChannelId)),
    db
      .select({ youtubeChannelId: sourcesTable.youtubeChannelId })
      .from(sourcesTable)
      .where(
        and(
          eq(sourcesTable.isInterviewChannel, true),
          isNotNull(sourcesTable.youtubeChannelId)
        )
      ),
  ]);

  const interviewChannelIds = new Set(interviewSources.map((source) => source.youtubeChannelId).filter(Boolean));
  const nonHostPeople = people.filter((person) => !interviewChannelIds.has(person.youtubeChannelId));

  let inserted = 0;

  const results = await Promise.allSettled(
    nonHostPeople.map(async (person: { id: number; name: string; youtubeChannelId: string | null }) => {
      const rssUrl = YT_CHANNEL_RSS(person.youtubeChannelId!);
      let items: YouTubeItem[];
      try {
        items = await fetchChannel(rssUrl);
      } catch (err) {
        logger.warn({ rssUrl, name: person.name, err }, "Failed to fetch YouTube RSS");
        return;
      }

      for (const item of items.slice(0, 15)) {
        const videoUrl = item.link ?? "";
        const videoId = extractVideoId(videoUrl);
        if (!videoId) continue;

        const title = item.title ?? "";
        const description = videoDescription(item);
        if (!isPrimaryInterviewLike(title, videoUrl, true)) continue;

        const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

        try {
          await db
            .insert(interviewsTable)
            .values({
              personId: person.id,
              videoId,
              channelId: person.youtubeChannelId!,
              channelName: person.name,
              title,
              url: `https://www.youtube.com/watch?v=${videoId}`,
              thumbnailUrl,
              description: description.slice(0, 2000),
              publishedAt: item.pubDate ? new Date(item.pubDate) : null,
              isOriginalSource: true,
            })
            .onConflictDoUpdate({
              target: interviewsTable.videoId,
              set: {
                personId: person.id,
                channelId: person.youtubeChannelId!,
                channelName: person.name,
                title,
                url: `https://www.youtube.com/watch?v=${videoId}`,
                thumbnailUrl,
                description: description.slice(0, 2000),
                publishedAt: item.pubDate ? new Date(item.pubDate) : null,
                isOriginalSource: true,
              },
            });
          inserted++;
        } catch (err) {
          logger.error({ videoId, err }, "Failed to insert interview");
        }
      }
    })
  );

  const failed = results.filter((r: PromiseSettledResult<unknown>) => r.status === "rejected").length;
  if (failed > 0) {
    logger.warn({ failed }, "Some person channel fetches failed");
  }

  logger.info({ inserted }, "YouTube interview fetch complete");
  return inserted;
}

let lastFetchedAt: Date | null = null;
let fetchTimer: ReturnType<typeof setInterval> | null = null;

export async function fetchInterviewerChannels(): Promise<number> {
  const channels = await db
    .select({
      id: sourcesTable.id,
      name: sourcesTable.name,
      youtubeChannelId: sourcesTable.youtubeChannelId,
    })
    .from(sourcesTable)
    .where(
      and(
        eq(sourcesTable.isInterviewChannel, true),
        isNotNull(sourcesTable.youtubeChannelId)
      )
    );

  if (channels.length === 0) return 0;

  // Build a name-to-id lookup from people table for attribution
  const allPeople = await db
    .select({ id: peopleTable.id, name: peopleTable.name })
    .from(peopleTable);

  let inserted = 0;

  const results = await Promise.allSettled(
    channels.map(async (channel: { id: number; name: string; youtubeChannelId: string | null }) => {
      const rssUrl = YT_CHANNEL_RSS(channel.youtubeChannelId!);
      let items: YouTubeItem[];
      try {
        items = await fetchChannel(rssUrl);
      } catch (err) {
        logger.warn({ rssUrl, name: channel.name, err }, "Failed to fetch interviewer channel RSS");
        return;
      }

      for (const item of items.slice(0, 20)) {
        const videoUrl = item.link ?? "";
        const videoId = extractVideoId(videoUrl);
        if (!videoId) continue;

        const title = item.title ?? "";
        const description = videoDescription(item);
        const matchedPersonId = matchTrackedPerson(title, allPeople, channel.name);
        if (!isPrimaryInterviewLike(title, videoUrl, matchedPersonId !== null)) continue;

        const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

        try {
          await db
            .insert(interviewsTable)
            .values({
              personId: matchedPersonId ?? null,
              videoId,
              channelId: channel.youtubeChannelId!,
              channelName: channel.name,
              title,
              url: `https://www.youtube.com/watch?v=${videoId}`,
              thumbnailUrl,
              description: description.slice(0, 2000),
              publishedAt: item.pubDate ? new Date(item.pubDate) : null,
              isOriginalSource: true,
            })
            .onConflictDoUpdate({
              target: interviewsTable.videoId,
              set: {
                personId: matchedPersonId ?? null,
                channelId: channel.youtubeChannelId!,
                channelName: channel.name,
                title,
                url: `https://www.youtube.com/watch?v=${videoId}`,
                thumbnailUrl,
                description: description.slice(0, 2000),
                publishedAt: item.pubDate ? new Date(item.pubDate) : null,
                isOriginalSource: true,
              },
            });
          inserted++;
        } catch (err) {
          logger.error({ videoId, err }, "Failed to insert interviewer channel video");
        }
      }
    })
  );

  const failed = results.filter((r: PromiseSettledResult<unknown>) => r.status === "rejected").length;
  if (failed > 0) {
    logger.warn({ failed }, "Some interviewer channel fetches failed");
  }

  logger.info({ inserted }, "YouTube interviewer channel fetch complete");
  return inserted;
}

export function startInterviewScheduler(intervalMs = 60 * 60 * 1000) {
  if (fetchTimer) return;
  Promise.all([fetchPersonInterviews(), fetchInterviewerChannels()])
    .then(() => { lastFetchedAt = new Date(); })
    .catch((e) => {
      logger.error({ err: e }, "Initial interview fetch failed");
    });
  fetchTimer = setInterval(async () => {
    try {
      await Promise.all([fetchPersonInterviews(), fetchInterviewerChannels()]);
      lastFetchedAt = new Date();
    } catch (e) {
      logger.error({ err: e }, "Scheduled interview fetch failed");
    }
  }, intervalMs);
}

export function getInterviewLastFetchedAt() { return lastFetchedAt; }
