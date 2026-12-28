import Parser from "rss-parser";
import { db } from "@workspace/db";
import { feedItemsTable, peopleTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { logger } from "./logger";
import { canonicalUrl } from "./canonical-url";
import { mapSettled } from "./concurrency";

const FETCH_CONCURRENCY = 10;

const parser = new Parser({
  timeout: 10000,
  headers: { "User-Agent": "AI-Industry-Hub/1.0 RSS Reader" },
  customFields: {
    item: [["media:content", "mediaContent"], ["media:thumbnail", "mediaThumbnail"]],
  },
});

const BING_NEWS_RSS = (query: string) =>
  `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=RSS`;

// `aiOnly` feeds cover general news, so only their AI stories are kept.
const SOURCE_FEEDS: { name: string; url: string; aiOnly?: boolean }[] = [
  { name: "Simon Willison's Weblog", url: "https://simonwillison.net/atom/everything/" },
  { name: "OpenAI News", url: "https://openai.com/news/rss.xml" },
  { name: "OpenAI Research", url: BING_NEWS_RSS("site:openai.com/research AI") },
  { name: "Anthropic Research", url: BING_NEWS_RSS("site:anthropic.com/research AI") },
  { name: "Google DeepMind Blog", url: "https://deepmind.google/blog/rss.xml" },
  { name: "Lilian Weng's Blog", url: "https://lilianweng.github.io/index.xml" },
  { name: "The Batch (DeepLearning.AI)", url: BING_NEWS_RSS("deeplearning.ai \"the batch\" newsletter") },
  { name: "Latent Space", url: "https://www.latent.space/feed" },
  { name: "The Neuron", url: BING_NEWS_RSS("\"The Neuron\" AI newsletter daily") },
  { name: "Ben's Bites", url: "https://www.bensbites.com/feed" },
  { name: "TLDR AI", url: "https://tldr.tech/api/rss/ai" },
  { name: "3Blue1Brown", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCYO_jab_esuFRV4b17AJtAw" },
  // News Websites
  { name: "Reuters AI", url: BING_NEWS_RSS("site:reuters.com/technology/artificial-intelligence AI") },
  { name: "The Information AI", url: "https://www.theinformation.com/feed", aiOnly: true },
  { name: "Financial Times AI", url: "https://www.ft.com/artificial-intelligence?format=rss" },
  { name: "Bloomberg AI", url: "https://feeds.bloomberg.com/technology/news.rss", aiOnly: true },
  { name: "Semafor Technology", url: "https://www.semafor.com/rss.xml", aiOnly: true },
  { name: "Google Research Blog", url: "https://research.google/blog/rss" },
  { name: "The Verge - AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
  { name: "WIRED - AI", url: "https://www.wired.com/feed/tag/ai/latest/rss" },
  { name: "TechCrunch - AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "The Guardian - AI", url: "https://www.theguardian.com/technology/artificialintelligenceai/rss" },
  { name: "Ars Technica - AI", url: "https://feeds.arstechnica.com/arstechnica/index" },
  { name: "KDnuggets", url: "https://www.kdnuggets.com/feed/" },
  { name: "Hacker News - AI", url: "https://hnrss.org/newest?q=AI+LLM+machine+learning&count=20" },
  // Research & Company Blogs
  { name: "Quanta Magazine AI", url: "https://www.quantamagazine.org/feed/", aiOnly: true },
  { name: "Nature Machine Intelligence", url: "https://www.nature.com/natmachintell.rss" },
  { name: "Scientific American AI", url: "http://rss.sciam.com/ScientificAmerican-Global", aiOnly: true },
  { name: "Communications of the ACM AI/ML", url: BING_NEWS_RSS("site:cacm.acm.org/category/artificial-intelligence-machine-learning") },
  { name: "Meta AI Blog", url: BING_NEWS_RSS("site:ai.meta.com/blog AI") },
  { name: "Microsoft Research Blog", url: "https://www.microsoft.com/en-us/research/feed/" },
  { name: "AWS Machine Learning Blog", url: "https://aws.amazon.com/blogs/machine-learning/feed/" },
  { name: "MIRI Blog", url: "https://intelligence.org/feed/" },
  { name: "O'Reilly AI & ML", url: "https://www.oreilly.com/radar/topics/ai-ml/feed/index.xml" },
  // Expanded sources
  { name: "VentureBeat AI", url: "https://venturebeat.com/category/ai/feed/" },
  { name: "MIT Technology Review - AI", url: "https://www.technologyreview.com/feed/" },
  { name: "IEEE Spectrum - AI", url: "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss" },
  { name: "Import AI (Jack Clark)", url: "https://jack-clark.net/feed/" },
  { name: "Interconnects (Nathan Lambert)", url: "https://www.interconnects.ai/feed" },
  { name: "One Useful Thing (Ethan Mollick)", url: "https://www.oneusefulthing.org/feed" },
  { name: "Gary Marcus Substack", url: "https://garymarcus.substack.com/feed" },
  { name: "Stratechery", url: "https://stratechery.com/feed/" },
  { name: "Ahead of AI (Sebastian Raschka)", url: "https://magazine.sebastianraschka.com/feed" },
  { name: "AI Alignment Forum", url: "https://www.alignmentforum.org/feed.xml" },
  { name: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml" },
  { name: "SemiAnalysis", url: "https://semianalysis.com/feed" },
  { name: "Stanford HAI", url: BING_NEWS_RSS("site:hai.stanford.edu artificial intelligence") },
  { name: "Stanford AI Index", url: BING_NEWS_RSS("site:hai.stanford.edu/ai-index") },
  { name: "Brookings AI & Emerging Technology", url: BING_NEWS_RSS("site:brookings.edu/projects/artificial-intelligence-and-emerging-technology-initiative") },
  { name: "Lawfare AI", url: BING_NEWS_RSS("site:lawfaremedia.org artificial intelligence") },
  { name: "CSET Publications", url: "https://cset.georgetown.edu/feed/", aiOnly: true },
  { name: "NIST AI", url: "https://www.nist.gov/news-events/news/rss.xml", aiOnly: true },
  { name: "OECD.AI", url: BING_NEWS_RSS("site:oecd.ai") },
  { name: "EU AI Office", url: "https://digital-strategy.ec.europa.eu/en/rss.xml", aiOnly: true },
  { name: "Mistral Blog", url: BING_NEWS_RSS("Mistral AI model release") },
];

const AI_TERMS =
  /\b(AI|A\.I\.|AGI|LLMs?|GPT|ChatGPT|OpenAI|Anthropic|Claude|Gemini|DeepMind|Nvidia|chatbots?|artificial intelligence|machine learning|deep learning|neural networks?|language models?)\b/i;

function isAboutAI(item: Parser.Item): boolean {
  return AI_TERMS.test(`${item.title ?? ""} ${item.contentSnippet ?? ""}`);
}

function extractImage(item: Parser.Item & { mediaContent?: { $?: { url?: string } }; mediaThumbnail?: { $?: { url?: string } } }): string | null {
  if (item.mediaContent?.["$"]?.url) return item.mediaContent["$"].url;
  if (item.mediaThumbnail?.["$"]?.url) return item.mediaThumbnail["$"].url;
  return null;
}

function extractSourceName(link: string): string {
  try {
    const url = new URL(link);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return "Unknown Source";
  }
}

async function fetchFeed(url: string, label: string): Promise<Parser.Item[]> {
  try {
    const feed = await parser.parseURL(url);
    return feed.items ?? [];
  } catch (err) {
    logger.warn({ url, label, err }, "Failed to fetch RSS feed");
    return [];
  }
}

function parsePublished(item: Parser.Item): Date | null {
  const raw = item.isoDate ?? item.pubDate;
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  // A future date would pin the story to the top of the feed.
  return date.getTime() > Date.now() ? new Date() : date;
}

async function upsertItems(
  items: Parser.Item[],
  personId: number | null,
  sourceName: string,
  type: string
) {
  let inserted = 0;
  for (const item of items.slice(0, 20)) {
    if (!item.link || !item.title) continue;
    const url = canonicalUrl(item.link);

    try {
      await db
        .insert(feedItemsTable)
        .values({
          personId: personId ?? undefined,
          title: item.title,
          url,
          description: item.contentSnippet?.slice(0, 400) ?? item.summary?.slice(0, 400) ?? null,
          sourceName,
          sourceUrl: extractSourceName(url) ? `https://${extractSourceName(url)}` : null,
          imageUrl: extractImage(item as Parameters<typeof extractImage>[0]),
          publishedAt: parsePublished(item),
          type,
        })
        .onConflictDoUpdate({
          target: feedItemsTable.url,
          // On conflict: preserve existing personId if already set, otherwise take the incoming value.
          // This ensures Bing News per-person articles link to the correct person even if the URL
          // was previously inserted from a general source feed with personId = null.
          set: { personId: sql`COALESCE(feed_items.person_id, EXCLUDED.person_id)` },
        });
      inserted++;
    } catch (e) {
      logger.warn({ err: e, url: item.link, personId, sourceName }, "upsertItems: db error, skipping item");
    }
  }
  return inserted;
}

let _lastRefreshedAt: Date | null = null;

export function getLastRefreshedAt(): Date | null {
  return _lastRefreshedAt;
}

let _inFlight: Promise<number> | null = null;

/** Overlapping callers share one refresh instead of stacking up. */
export function refreshFeeds(): Promise<number> {
  _inFlight ??= runRefresh().finally(() => { _inFlight = null; });
  return _inFlight;
}

async function runRefresh(): Promise<number> {
  logger.info("Starting RSS feed refresh...");
  let personTotal = 0;
  let sourceTotal = 0;

  // Fetch Bing News for each tracked person (Bing works from cloud servers; Google News blocks them)
  const people = await db.select({ id: peopleTable.id, name: peopleTable.name }).from(peopleTable);
  logger.info({ count: people.length }, "Fetching Bing News for tracked people");

  const personResults = await mapSettled(people, FETCH_CONCURRENCY, async (person) => {
      const query = `"${person.name}" AI`;
      const items = await fetchFeed(BING_NEWS_RSS(query), person.name);
      const count = await upsertItems(items, person.id, "Bing News", "news");
      if (count > 0) logger.info({ person: person.name, personId: person.id, count }, "Upserted person feed items");
      return count;
    });

  for (const r of personResults) {
    if (r.status === "fulfilled") personTotal += r.value;
    else logger.warn({ err: r.reason }, "Person feed fetch failed");
  }

  // Fetch curated source RSS feeds (not person-specific)
  const sourceResults = await mapSettled(SOURCE_FEEDS, FETCH_CONCURRENCY, async ({ name, url, aiOnly }) => {
      const fetched = await fetchFeed(url, name);
      const items = aiOnly ? fetched.filter(isAboutAI) : fetched;
      return upsertItems(items, null, name, "article");
    });

  for (const r of sourceResults) {
    if (r.status === "fulfilled") sourceTotal += r.value;
    else logger.warn({ err: r.reason }, "Source feed fetch failed");
  }

  const total = personTotal + sourceTotal;
  if (total > 0) _lastRefreshedAt = new Date();
  logger.info({ total, personTotal, sourceTotal, peopleCount: people.length }, "Feed refresh complete");
  return total;
}
