import { GoogleAuth } from "google-auth-library";
import { db } from "@workspace/db";
import { interviewsTable } from "@workspace/db/schema";
import { isNull, and, eq, gte, desc, sql, type Column } from "drizzle-orm";
import { logger } from "./logger";

// Uses Application Default Credentials on Cloud Run (no API key needed).
// Requires GOOGLE_CLOUD_PROJECT env var, or falls back to GCP metadata server.
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT ?? process.env.GCLOUD_PROJECT ?? "";
const LOCATION = process.env.GEMINI_LOCATION ?? "global";
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";

const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] });

type GenerateContentResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

async function generateJson(prompt: string): Promise<string | null> {
  const project = PROJECT_ID || (await auth.getProjectId());
  const host = LOCATION === "global" ? "aiplatform.googleapis.com" : `${LOCATION}-aiplatform.googleapis.com`;
  const client = await auth.getClient();
  const { data } = await client.request<GenerateContentResponse>({
    url: `https://${host}/v1/projects/${project}/locations/${LOCATION}/publishers/google/models/${MODEL}:generateContent`,
    method: "POST",
    timeout: 60_000,
    data: {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 4096, responseMimeType: "application/json" },
    },
  });
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

const SUMMARY_PROMPT = (title: string, description: string) => `
You are an AI analyst for isagihere.wiki, a platform tracking AI industry progress.

Analyze this YouTube video about AI and generate structured intelligence for our readers.

VIDEO TITLE: ${title}
DESCRIPTION: ${description}

Respond ONLY with valid JSON matching this exact structure:
{
  "summary": "2-3 sentence summary focused on what AI-relevant things were discussed.",
  "keyTakeaways": [
    "Takeaway 1 about AGI, new models, safety, or AI capabilities",
    "Takeaway 2",
    "Takeaway 3"
  ],
  "topics": ["AGI timeline", "new model", "safety", "capabilities", "investment", "regulation"]
}

Rules:
- summary: max 280 characters, present tense
- keyTakeaways: 3-5 items, each max 120 characters, start with a verb
- topics: pick ONLY from: ["AGI timeline", "new model", "capabilities", "safety", "alignment", "investment", "regulation", "benchmark", "open source", "reasoning", "agents", "multimodal"]
- Use ONLY what the title and description state. Never invent claims, quotes or numbers
- If the description is too short to analyze, return null for all fields
`;

// Too little text to summarise honestly, so do not ask.
const MIN_DESCRIPTION_LENGTH = 80;
const length = (column: Column) => sql<number>`length(${column})`;

export async function generateMissingSummaries(batchSize = 5): Promise<number> {
  const pending = await db
    .select()
    .from(interviewsTable)
    .where(and(isNull(interviewsTable.aiSummary), gte(length(interviewsTable.description), MIN_DESCRIPTION_LENGTH)))
    .orderBy(desc(interviewsTable.publishedAt))
    .limit(batchSize);

  let processed = 0;
  for (const interview of pending) {
    try {
      const text = await generateJson(SUMMARY_PROMPT(interview.title, interview.description ?? ""));
      if (!text) continue;

      let parsed: { summary?: string; keyTakeaways?: string[]; topics?: string[] } | null = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        logger.warn({ interviewId: interview.id }, "Failed to parse summary JSON");
        continue;
      }

      if (!parsed?.summary) continue;

      await db
        .update(interviewsTable)
        .set({
          aiSummary: parsed.summary,
          keyTakeaways: JSON.stringify(parsed.keyTakeaways ?? []),
          topics: JSON.stringify(parsed.topics ?? []),
          summaryGeneratedAt: new Date(),
        })
        .where(eq(interviewsTable.id, interview.id));

      processed++;
    } catch (err) {
      logger.warn({ interviewId: interview.id, err }, "Failed to generate summary");
    }
  }

  return processed;
}
