import { Router, type IRouter } from "express";
import { refreshFeeds } from "../lib/rss-fetcher";
import { fetchPersonInterviews, fetchInterviewerChannels } from "../lib/youtube-fetcher";
import { generateMissingSummaries } from "../lib/interview-summarizer";
import { verifyScheduler } from "../middlewares/verifyScheduler";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// Called by Cloud Scheduler. The work runs inside the request on purpose: Cloud Run only
// guarantees CPU while a request is open, so background timers get throttled and time out.
router.post("/internal/refresh-feeds", verifyScheduler, async (_req, res) => {
  try {
    const fetched = await refreshFeeds();
    // Every source failing at once is an outage, so report it as one.
    res.status(fetched > 0 ? 200 : 502).json({ ok: fetched > 0, fetched });
  } catch (err) {
    logger.error({ err }, "Error refreshing feeds via scheduler");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post("/internal/fetch-interviews", verifyScheduler, async (_req, res) => {
  try {
    const [people, channels] = await Promise.all([fetchPersonInterviews(), fetchInterviewerChannels()]);
    const summarized = await generateMissingSummaries(10);
    res.json({ ok: true, people, channels, summarized });
  } catch (err) {
    logger.error({ err }, "Error fetching interviews via scheduler");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
