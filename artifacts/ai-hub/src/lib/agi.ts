/** Date the entries below were last checked against their sources. Update it with them. */
export const PREDICTIONS_REVIEWED = "2026-12-28";

export interface Prediction {
  id: string;
  person: string;
  org: string;
  orgColor: string;
  statementDate: string;
  statementContext: string;
  quote: string;
  /** True when `quote` is our summary of reported remarks, not the speaker's exact words. */
  paraphrase?: boolean;
  /** Midpoint of the window the speaker gave (our arithmetic), or the forecast's own median. */
  agiDate: Date | null;
  daysNote: string;
  /** Only set when the source itself states a probability. Never estimate one. */
  confidence?: number;
  /** Editorial credibility weight, 0-1.5. */
  weight: number;
  isSpecial?: boolean;
  specialNote?: string;
  sourceUrl: string;
}

export const PREDICTIONS: Prediction[] = [
  {
    id: "amodei",
    person: "Dario Amodei",
    org: "Anthropic",
    orgColor: "#d97706",
    statementDate: "2026-02-13",
    statementContext: "Dwarkesh Podcast, on a \"country of geniuses in a data center\"",
    quote: "I have a hunch\u2014this is more like a 50/50 thing\u2014that it\u2019s going to be more like one to two, maybe more like one to three.",
    agiDate: new Date("2028-02-13"),
    daysNote: "1\u20133 years from Feb 2026 (midpoint)",
    confidence: 50,
    weight: 1.2,
    sourceUrl: "https://www.dwarkesh.com/p/dario-amodei-2",
  },
  {
    id: "hassabis",
    person: "Demis Hassabis",
    org: "Google DeepMind / Alphabet",
    orgColor: "#4285f4",
    statementDate: "2026-10-21",
    statementContext: "Wall Street Journal profile, as reported by FourWeekMBA",
    quote: "Now expects AGI within two to three years, down from five to ten years in early 2025.",
    paraphrase: true,
    agiDate: new Date("2029-04-21"),
    daysNote: "2\u20133 years from Oct 2026 (midpoint)",
    weight: 1.0,
    sourceUrl: "https://fourweekmba.com/ai-hassabiss-agi-clock-falls-to-2-3-years-how-rivals-compare/",
  },
  {
    id: "altman",
    person: "Sam Altman",
    org: "OpenAI",
    orgColor: "#10a37f",
    statementDate: "2026-08-26",
    statementContext: "TIME interview",
    quote: "Expects OpenAI to have an internal system he would call AGI by the end of 2026.",
    paraphrase: true,
    agiDate: new Date("2026-12-31"),
    daysNote: "By end of 2026 (internal system)",
    weight: 0,
    isSpecial: true,
    specialNote:
      "Refers to an unreleased, internal OpenAI system judged by OpenAI's own definition, so outsiders cannot verify it. Excluded from composite \u2014 definition mismatch.",
    sourceUrl: "https://time.com/article/2026/08/26/openai-sam-altman-interview/",
  },
  {
    id: "huang",
    person: "Jensen Huang",
    org: "Nvidia",
    orgColor: "#76b900",
    statementDate: "2026-03-23",
    statementContext: "Lex Fridman Podcast #494",
    quote: "I think it\u2019s now. I think we\u2019ve achieved AGI.",
    agiDate: null,
    daysNote: "Declared already achieved",
    weight: 0,
    isSpecial: true,
    specialNote:
      "Huang was answering a narrow definition put to him: an AI that can start, grow and run a successful technology company. Excluded from composite \u2014 definition mismatch.",
    sourceUrl: "https://lexfridman.com/jensen-huang-transcript",
  },
  {
    id: "legg",
    person: "Shane Legg",
    org: "Google DeepMind",
    orgColor: "#4285f4",
    statementDate: "2025-12-14",
    statementContext: "Google DeepMind podcast, reported by The Decoder",
    quote: "Puts the odds of \u201cminimal AGI\u201d at 50 percent by 2028.",
    paraphrase: true,
    agiDate: new Date("2028-07-01"),
    daysNote: "50% by 2028 (mid-year)",
    confidence: 50,
    weight: 0.8,
    sourceUrl: "https://the-decoder.com/deepmind-co-founder-shane-legg-sees-50-percent-chance-of-minimal-agi-by-2028/",
  },
  {
    id: "musk",
    person: "Elon Musk",
    org: "xAI / Tesla",
    orgColor: "#1d9bf0",
    statementDate: "2026-01-22",
    statementContext: "World Economic Forum, Davos",
    quote: "We might have AI that is smarter than any human by end of this year, and no later than next year.",
    agiDate: new Date("2027-07-01"),
    daysNote: "End of 2026 to end of 2027 (midpoint)",
    weight: 0.7,
    sourceUrl: "https://whatsuptesla.com/2026/01/27/transcript-elon-musk-at-davos-world-economic-forum-jan-2026/",
  },
  {
    id: "son",
    person: "Masayoshi Son",
    org: "SoftBank",
    orgColor: "#e4002b",
    statementDate: "2024-06-21",
    statementContext: "SoftBank annual general meeting, reported by CNBC",
    quote: "AGI, one to 10 times smarter than humans, will arrive in the next three to five years.",
    paraphrase: true,
    agiDate: new Date("2028-06-21"),
    daysNote: "3\u20135 years from Jun 2024 (midpoint)",
    weight: 0.6,
    sourceUrl: "https://www.nbcchicago.com/news/business/money-report/softbank-ceo-says-ai-that-is-10000-times-smarter-than-humans-will-come-out-in-10-years/3469202/",
  },
  {
    id: "metaculus",
    person: "Metaculus Crowd",
    org: "1,900 Forecasters",
    orgColor: "#8b5cf6",
    statementDate: "2026-12-28",
    statementContext: "Community median, read on this date",
    quote: "When will the first general AI system be devised, tested, and publicly announced?",
    agiDate: new Date("2030-05-18"),
    daysNote: "Crowd median: May 18, 2030",
    confidence: 50,
    weight: 1.0,
    sourceUrl: "https://www.metaculus.com/questions/5121/date-of-artificial-general-intelligence/",
  },
];

export function computeComposite(predictions: Prediction[], referenceDate: Date): number {
  // A window that has already passed says nothing about when AGI arrives, so it drops out.
  const active = predictions.filter((p) => p.agiDate !== null && p.weight > 0 && p.agiDate >= referenceDate);
  if (active.length === 0) return 0;
  const totalWeight = active.reduce((s, p) => s + p.weight, 0);
  const weightedSum = active.reduce((s, p) => {
    const days = Math.round((p.agiDate!.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
    return s + days * p.weight;
  }, 0);
  return Math.round(weightedSum / totalWeight);
}

export function getAgiTargetDate(): Date {
  const now = new Date();
  const midnightNow = new Date(now);
  midnightNow.setHours(0, 0, 0, 0);
  const compositeDays = computeComposite(PREDICTIONS, midnightNow);
  return new Date(midnightNow.getTime() + compositeDays * 24 * 60 * 60 * 1000);
}
