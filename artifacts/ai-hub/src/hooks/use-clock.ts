import { useEffect, useState } from "react";
import { computeComposite, type Prediction } from "@/lib/agi";

const pad = (n: number, len = 2) => String(n).padStart(len, "0");

/** Live countdown to the weighted composite date of a set of predictions. */
export function useClock(predictions: Prediction[]) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const targetMs = midnight.getTime() + computeComposite(predictions, midnight) * 24 * 60 * 60 * 1000;
  const totalSecs = Math.floor(Math.max(0, targetMs - now.getTime()) / 1000);
  return {
    days: pad(Math.floor(totalSecs / 86400), 3),
    hours: pad(Math.floor((totalSecs % 86400) / 3600)),
    mins: pad(Math.floor((totalSecs % 3600) / 60)),
    secs: pad(totalSecs % 60),
  };
}
