import type { Request, Response, NextFunction } from "express";
import { OAuth2Client } from "google-auth-library";
import { logger } from "../lib/logger";

const oauth = new OAuth2Client();

/** Only accepts Google-signed OIDC tokens issued to our Cloud Scheduler service account. */
export async function verifyScheduler(req: Request, res: Response, next: NextFunction): Promise<void> {
  const audience = process.env.SCHEDULER_AUDIENCE;
  const email = process.env.SCHEDULER_SA_EMAIL;
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!audience || !email || !token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const payload = (await oauth.verifyIdToken({ idToken: token, audience })).getPayload();
    if (payload?.email !== email || !payload.email_verified) throw new Error("unexpected caller");
  } catch (err) {
    logger.warn({ err }, "Rejected scheduler request");
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
