/** Date the entries below were last checked against their sources. Update it with them. */
export const PREDICTIONS_REVIEWED = "2026-12-31";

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
  /**
   * Midpoint of the window the speaker gave (our arithmetic), or the forecast's own median.
   * "Within N years" uses the full N years, the latest date the speaker allowed.
   */
  targetDate: Date | null;
  daysNote: string;
  /** Only set when the source itself states a probability. Never estimate one. */
  confidence?: number;
  /** Editorial credibility weight, 0-1.5, before the recency adjustment. */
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
    statementDate: "2026-06-01",
    statementContext: "Essay, \"Policy on the AI Exponential\" (dated June 2026)",
    quote: "If these scaling laws continue for only a year or two longer, we are likely to get what I\u2019ve called Powerful AI.",
    targetDate: new Date("2027-12-01"),
    daysNote: "1\u20132 years from Jun 2026 (midpoint)",
    weight: 1.2,
    sourceUrl: "https://darioamodei.com/post/policy-on-the-ai-exponential",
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
    targetDate: new Date("2029-04-21"),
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
    targetDate: new Date("2026-12-31"),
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
    targetDate: null,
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
    targetDate: new Date("2028-07-01"),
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
    targetDate: new Date("2027-07-01"),
    daysNote: "End of 2026 to end of 2027 (midpoint)",
    weight: 0.7,
    sourceUrl: "https://whatsuptesla.com/2026/01/27/transcript-elon-musk-at-davos-world-economic-forum-jan-2026/",
  },
  {
    id: "lifland",
    person: "Eli Lifland",
    org: "AI Futures Project",
    orgColor: "#ec4899",
    statementDate: "2026-11-10",
    statementContext: "Q3.5 timelines update, on AI better than top experts at virtually all tasks",
    quote: "Puts his median for \u201cTop-Expert-Dominating AI\u201d at September 2028.",
    paraphrase: true,
    targetDate: new Date("2028-09-15"),
    daysNote: "Median: Sep 2028",
    confidence: 50,
    weight: 1.0,
    sourceUrl: "https://blog.aifutures.org/p/q35-timelines-update-looks-like-the",
  },
  {
    id: "karpathy",
    person: "Andrej Karpathy",
    org: "Anthropic",
    orgColor: "#d97706",
    statementDate: "2025-10-17",
    statementContext: "Dwarkesh Podcast, \"AGI is still a decade away\" (before he joined Anthropic)",
    quote: "It will take about a decade to work through all of those issues.",
    targetDate: new Date("2035-10-17"),
    daysNote: "About 10 years from Oct 2025",
    weight: 0.8,
    sourceUrl: "https://www.dwarkesh.com/p/andrej-karpathy",
  },
  {
    id: "metaculus",
    person: "Metaculus Crowd",
    org: "1,900 Forecasters",
    orgColor: "#8b5cf6",
    statementDate: "2026-12-28",
    statementContext: "Community median, read on this date",
    quote: "When will the first general AI system be devised, tested, and publicly announced?",
    targetDate: new Date("2030-05-18"),
    daysNote: "Crowd median: May 18, 2030",
    confidence: 50,
    weight: 1.0,
    sourceUrl: "https://www.metaculus.com/questions/5121/date-of-artificial-general-intelligence/",
  },
];

/** Forecasts for artificial superintelligence: AI well beyond the best humans at nearly everything. */
export const ASI_PREDICTIONS: Prediction[] = [
  {
    id: "asi-sentinel",
    person: "Sentinel Forecasters",
    org: "Sentinel",
    orgColor: "#8b5cf6",
    statementDate: "2026-11-09",
    statementContext: "Forecaster median, absent a strong governance intervention",
    quote: "Median 2028.2 for ASI, with a 10th to 90th percentile range of 2027.2 to 2047.5.",
    paraphrase: true,
    targetDate: new Date("2028-03-14"),
    daysNote: "Median: early 2028",
    confidence: 50,
    weight: 1.0,
    sourceUrl: "https://blog.sentinel-team.org/p/anthropic-warns-of-imminent-dramatically",
  },
  {
    id: "asi-hinton",
    person: "Geoffrey Hinton",
    org: "University of Toronto",
    orgColor: "#14b8a6",
    statementDate: "2026-11-11",
    statementContext: "Remarks in Dublin, as reported by explainx.ai, on AI getting smarter than us",
    quote: "It might happen within 10 years.",
    targetDate: new Date("2036-11-11"),
    daysNote: "Within 10 years of Nov 2026 (outer limit)",
    weight: 1.0,
    sourceUrl: "https://explainx.ai/blog/hinton-18-months-superintelligence-christiano-dublin-claimed-vs-verified-december-2026",
  },
  {
    id: "asi-son",
    person: "Masayoshi Son",
    org: "SoftBank",
    orgColor: "#e4002b",
    statementDate: "2026-06-05",
    statementContext: "CNBC interview, on artificial superintelligence",
    quote: "Now, I say it\u2019s coming in the next two years.",
    targetDate: new Date("2028-06-05"),
    daysNote: "Within 2 years of Jun 2026 (outer limit)",
    weight: 0.6,
    sourceUrl: "https://www.cnbc.com/2026/06/05/softbank-masayoshi-son-openai-model-super-intelligence.html",
  },
  {
    id: "asi-altman",
    person: "Sam Altman",
    org: "OpenAI",
    orgColor: "#10a37f",
    statementDate: "2026-02-21",
    statementContext: "India AI Impact Summit, reported by MediaNama",
    quote: "We believe we may be only a couple of years away from early versions of true superintelligence.",
    targetDate: new Date("2028-02-21"),
    daysNote: "About 2 years from Feb 2026",
    weight: 1.0,
    sourceUrl: "https://www.medianama.com/2026/02/223-superintelligence-within-years-sam-altman-meta-ai-scientist-disagrees/",
  },
  {
    id: "asi-musk",
    person: "Elon Musk",
    org: "xAI / Tesla",
    orgColor: "#1d9bf0",
    statementDate: "2026-01-22",
    statementContext: "World Economic Forum, Davos",
    quote: "And probably 2030 or 2031\u20145 years from now\u2014AI will be smarter than all of humanity collectively.",
    targetDate: new Date("2031-01-01"),
    daysNote: "2030 or 2031 (midpoint)",
    weight: 0.7,
    sourceUrl: "https://whatsuptesla.com/2026/01/27/transcript-elon-musk-at-davos-world-economic-forum-jan-2026/",
  },
  {
    id: "asi-sutskever",
    person: "Ilya Sutskever",
    org: "Safe Superintelligence",
    orgColor: "#a3a3a3",
    statementDate: "2025-11-25",
    statementContext: "Dwarkesh Podcast, on AI that learns like a human and then becomes superhuman",
    quote: "I think like 5 to 20.",
    targetDate: new Date("2038-05-25"),
    daysNote: "5\u201320 years from Nov 2025 (midpoint)",
    weight: 1.0,
    sourceUrl: "https://www.dwarkesh.com/p/ilya-sutskever-2",
  },
];

const DAY_MS = 1000 * 60 * 60 * 24;

/** A statement counts for half as much after this many days, so recent ones lead. */
export const RECENCY_HALF_LIFE_DAYS = 180;

export function effectiveWeight(p: Prediction, referenceDate: Date): number {
  const ageDays = Math.max(0, (referenceDate.getTime() - new Date(p.statementDate).getTime()) / DAY_MS);
  return p.weight * Math.pow(0.5, ageDays / RECENCY_HALF_LIFE_DAYS);
}

export function computeComposite(predictions: Prediction[], referenceDate: Date): number {
  // A window that has already passed says nothing about when it arrives, so it drops out.
  const active = predictions.filter((p) => p.targetDate !== null && p.weight > 0 && p.targetDate >= referenceDate);
  if (active.length === 0) return 0;
  const totalWeight = active.reduce((s, p) => s + effectiveWeight(p, referenceDate), 0);
  const weightedSum = active.reduce((s, p) => {
    const days = Math.round((p.targetDate!.getTime() - referenceDate.getTime()) / DAY_MS);
    return s + days * effectiveWeight(p, referenceDate);
  }, 0);
  return Math.round(weightedSum / totalWeight);
}
