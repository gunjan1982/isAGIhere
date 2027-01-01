import { useState, useEffect } from "react";
import { ExternalLink } from "lucide-react";
import { PREDICTIONS, ASI_PREDICTIONS, PREDICTIONS_REVIEWED, RECENCY_HALF_LIFE_DAYS, computeComposite, effectiveWeight, isCounted, withoutAlreadyHere } from "@/lib/agi";

function daysBetween(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

const COMPETING_TRACKERS = [
  {
    name: "The AGI Clock",
    url: "https://theagiclock.com",
    algorithm: "Weighted average of expert predictions from Altman, Hinton, Musk, and others. Updates as new statements are made.",
  },
  {
    name: "AI Countdown",
    url: "https://aicountdown.com",
    algorithm: "Directly mirrors the Metaculus community median prediction with a live countdown clock.",
  },
  {
    name: "AI Doomsday Countdown",
    url: "https://aidoomsdaycountdown.com",
    algorithm: "Compares predictions from 8+ AI models, tracks benchmarks, funding, and safety research progress.",
  },
  {
    name: "Alan's Conservative AGI Countdown",
    url: "https://lifearchitect.ai/agi/",
    algorithm: "Milestone-based % completion. Includes embodiment (robotics) in AGI definition. Places current systems at ~88% of AGI.",
  },
  {
    name: "AI 2027",
    url: "https://ai-2027.com",
    algorithm: "Scenario-based analysis by AI safety researchers. Modal year 2027 with medians somewhat longer.",
  },
];

function formatDays(days: number): string {
  if (days <= 0) return "TODAY";
  if (days < 365) return `${days} days`;
  const years = Math.floor(days / 365);
  const rem = days % 365;
  const months = Math.floor(rem / 30);
  if (months === 0) return `${years} yr`;
  return `${years} yr ${months} mo`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function getVerdict(days: number): { label: string; color: string; sub: string } {
  if (days <= 0) return { label: "ALREADY HERE", color: "#22c55e", sub: "at least by one definition" };
  if (days < 365) return { label: "IMMINENT", color: "#f97316", sub: "< 1 year by weighted consensus" };
  if (days < 730) return { label: "CLOSE", color: "#f59e0b", sub: "1–2 years by weighted consensus" };
  if (days < 1460) return { label: "APPROACHING", color: "#d97706", sub: "2–4 years by weighted consensus" };
  return { label: "NOT YET", color: "#6b7280", sub: "4+ years by weighted consensus" };
}

export default function AgiTracker() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const clocks = [
    { id: "AGI", name: "AGI_CLOCK", definition: "AI that matches people across most thinking tasks", predictions: PREDICTIONS },
    { id: "ASI", name: "ASI_CLOCK", definition: "AI far beyond the best people at nearly everything", predictions: ASI_PREDICTIONS },
  ].map((c) => {
    const composite = computeComposite(c.predictions, now);
    const hereCount = c.predictions.filter((p) => p.alreadyHere && isCounted(p, now)).length;
    const withoutHere = computeComposite(withoutAlreadyHere(c.predictions), now);
    return { ...c, composite, hereCount, withoutHere, verdict: getVerdict(composite) };
  });

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header */}
      <section className="space-y-4 border-b border-border/50 pb-8">
        <div className="inline-flex items-center gap-2 border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-mono text-primary">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
          </span>
          PREDICTIONS_REVIEWED: {PREDICTIONS_REVIEWED}
        </div>
        <h1 className="text-4xl md:text-5xl font-bold font-mono tracking-tight">
          IS_AGI_HERE<span className="text-primary">?</span>
        </h1>
        <p className="text-muted-foreground font-mono text-sm max-w-2xl leading-relaxed">
          The AI Water Cooler AGI Clock and ASI Clock: weighted averages of public forecasts from AI lab leaders, researchers and forecasters. The countdowns are live; the forecasts behind them are reviewed by hand against their sources. They show what these people say, not when it will happen.
        </p>
      </section>

      {/* The two clocks */}
      <section className="grid md:grid-cols-2 gap-4">
        {clocks.map((c) => (
          <div key={c.id} className="border border-border/50 bg-card p-6 md:p-8 text-center relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-5"
              style={{
                backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 30px, ${c.verdict.color}30 30px, ${c.verdict.color}30 31px)`,
              }}
            />
            <div className="relative z-10 space-y-3">
              <h2 className="font-mono text-sm font-bold text-primary tracking-widest">{c.name}</h2>
              <p className="font-mono text-xs text-muted-foreground">{c.definition}</p>
              <div className="text-6xl lg:text-8xl font-bold font-mono tabular-nums" style={{ color: c.verdict.color }}>
                {Math.max(0, c.composite).toLocaleString()}
              </div>
              <div className="text-xl font-mono text-muted-foreground">{c.composite === 1 ? "day" : "days"}</div>
              <div className="pt-2 space-y-1">
                <div className="text-2xl font-bold font-mono" style={{ color: c.verdict.color }}>{c.verdict.label}</div>
                <div className="text-sm font-mono text-muted-foreground">{c.verdict.sub}</div>
              </div>
              <div className="text-xs font-mono text-muted-foreground border-t border-border/30 mt-4 pt-4">
                Average target: {formatDate(new Date(now.getTime() + c.composite * 86400000))}
              </div>
              {c.hereCount > 0 && (
                <div className="text-sm font-mono text-foreground">
                  <span className="font-bold tabular-nums">{c.withoutHere.toLocaleString()} days</span>
                  <span className="text-muted-foreground"> without the {c.hereCount} who say it's already here</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Algorithm explanation */}
      <section className="border border-border/50 bg-secondary/10 p-6 space-y-3">
        <h2 className="font-mono text-sm font-bold text-primary tracking-widest">HOW_WE_CALCULATE_THIS</h2>
        <div className="grid md:grid-cols-2 gap-4 text-sm font-mono text-muted-foreground">
          <div className="space-y-2">
            <div className="text-foreground font-semibold">Algorithm</div>
            <p>For each prediction: take the forecast's median, or the midpoint of the stated window, and convert it to <span className="text-primary">days from today</span>. Apply a <span className="text-primary">credibility weight</span> (our editorial judgement, based on proximity to frontier AI development). A statement then counts for <span className="text-primary">half as much every {RECENCY_HALF_LIFE_DAYS} days</span>, so recent ones lead. "Within N years" is counted as the full N years. Forecasts whose date has passed drop out. Anyone who says it is <span className="text-primary">already here counts as zero days</span>, whether or not others agree; the AGI Clock also shows the average without them. Altman's AGI forecast is shown but excluded because it refers to an unreleased internal system.</p>
          </div>
          <div className="space-y-2">
            <div className="text-foreground font-semibold">Share of each clock today</div>
            <div className="space-y-1 text-xs">
              {clocks.map((c) => {
                const active = c.predictions.filter((p) => isCounted(p, now));
                const total = active.reduce((s, p) => s + effectiveWeight(p, now), 0);
                return (
                  <div key={c.id} className="space-y-1 pb-2">
                    <div className="text-primary">{c.name}</div>
                    {active.map((p) => {
                      const share = Math.round((effectiveWeight(p, now) / total) * 100);
                      return (
                        <div key={p.id} className="flex items-center justify-between gap-4">
                          <span className="w-36 shrink-0 text-muted-foreground">{p.person}</span>
                          <div className="flex-1 h-1.5 bg-border/50">
                            <div className="h-full bg-primary/60" style={{ width: `${share}%` }} />
                          </div>
                          <span className="text-primary w-8 text-right">{share}%</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Prediction breakdown */}
      {clocks.map((c) => (
      <section key={c.id} className="space-y-4">
        <h2 className="text-xl font-bold font-mono text-foreground flex items-center gap-2 border-b border-border/50 pb-2">
          {c.name} — FORECASTS
        </h2>

        <div className="space-y-3">
          {[...c.predictions].sort((x, y) => y.statementDate.localeCompare(x.statementDate)).map((p) => {
            const daysAway = p.targetDate ? daysBetween(p.targetDate, now) : 0;
            const isOverdue = daysAway < 0 && p.targetDate !== null;
            return (
              <div
                key={p.id}
                className={`border bg-card p-5 space-y-3 transition-all ${p.isSpecial ? "border-yellow-500/40 bg-yellow-500/5" : "border-border/50 hover:border-primary/30"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-1 self-stretch flex-shrink-0 rounded-full"
                      style={{ backgroundColor: p.orgColor }}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-foreground">{p.person}</span>
                        <span className="text-xs font-mono text-muted-foreground border border-border/50 px-1.5 py-0.5">
                          {p.org}
                        </span>
                        {p.alreadyHere && (
                          <span className="text-xs font-mono text-green-400 border border-green-500/30 bg-green-500/10 px-1.5 py-0.5">
                            SAYS IT'S HERE
                          </span>
                        )}
                        {p.isSpecial && (
                          <span className="text-xs font-mono text-yellow-400 border border-yellow-500/30 bg-yellow-500/10 px-1.5 py-0.5">
                            SPECIAL_CASE
                          </span>
                        )}
                        {isOverdue && (
                          <span className="text-xs font-mono text-red-400 border border-red-500/30 bg-red-500/10 px-1.5 py-0.5">
                            OVERDUE
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-muted-foreground mt-0.5">
                        {p.statementContext} &mdash; {new Date(p.statementDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                      </div>
                    </div>
                  </div>

                  {/* Days meter */}
                  <div className="text-right shrink-0">
                    <div
                      className="text-2xl font-bold font-mono tabular-nums"
                      style={{ color: p.targetDate === null ? "#22c55e" : isOverdue ? "#ef4444" : p.orgColor }}
                    >
                      {p.targetDate === null ? "NOW" : isOverdue ? `${Math.abs(daysAway)}d late` : formatDays(daysAway)}
                    </div>
                    <div className="text-xs font-mono text-muted-foreground">{p.daysNote}</div>
                  </div>
                </div>

                {/* Quote */}
                <blockquote className="text-sm text-muted-foreground border-l-2 border-primary/30 pl-3 italic leading-relaxed">
                  {p.paraphrase ? <><span className="not-italic font-mono text-xs">SUMMARY: </span>{p.quote}</> : <>"{p.quote}"</>}
                </blockquote>

                {/* Confidence bar */}
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-muted-foreground w-36 shrink-0">STATED_PROBABILITY</span>
                  <div className="flex-1 h-1 bg-border/40">
                    <div
                      className="h-full transition-all"
                      style={{ width: `${p.confidence ?? 0}%`, backgroundColor: p.orgColor + "aa" }}
                    />
                  </div>
                  <span className="text-xs font-mono text-muted-foreground w-20 text-right">{p.confidence === undefined ? "NOT_GIVEN" : `${p.confidence}%`}</span>
                  <a
                    href={p.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary transition-colors shrink-0"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {/* Special note */}
                {p.specialNote && (
                  <div className="text-xs font-mono text-yellow-400/70 bg-yellow-500/5 border border-yellow-500/20 p-3 leading-relaxed">
                    NOTE: {p.specialNote}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      ))}

      {/* Other trackers */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold font-mono text-foreground flex items-center gap-2 border-b border-border/50 pb-2">
          COMPETING_TRACKERS — METHODOLOGY_COMPARISON
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          {COMPETING_TRACKERS.map((t) => (
            <div key={t.url} className="border border-border/50 bg-card p-4 space-y-2 hover:border-primary/30 transition-colors">
              <div className="flex items-center justify-between">
                <span className="font-bold font-mono text-sm">{t.name}</span>
                <a
                  href={t.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="text-xs text-muted-foreground font-mono leading-relaxed">{t.algorithm}</p>
            </div>
          ))}
        </div>
        <div className="text-xs font-mono text-muted-foreground border border-border/30 p-3 bg-secondary/10">
          METHODOLOGY_NOTE: Most trackers use the Metaculus community median as their primary signal. Our tracker differs by combining individual statements (Amodei, Hassabis, Legg, Lifland) with the crowd forecast, on the basis that these actors have material knowledge of internal capability progress.
        </div>
      </section>

      {/* Definitions sidebar */}
      <section className="border border-border/50 bg-secondary/5 p-6 space-y-4">
        <h2 className="font-mono text-sm font-bold text-primary tracking-widest">THE_DEFINITION_PROBLEM</h2>
        <p className="text-sm font-mono text-muted-foreground leading-relaxed">
          AGI matches people across most thinking tasks; ASI goes far beyond the best people. No definition is agreed, so forecasts diverge not just in timing but in what they are predicting:
        </p>
        <div className="grid md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="border border-border/30 p-3 space-y-1">
            <div className="text-primary font-semibold">HUANG DEFINITION</div>
            <div className="text-muted-foreground">In March 2026, an AI that can start, grow and run a successful technology company. His September claim gave no definition: <span className="text-green-400">already here.</span></div>
          </div>
          <div className="border border-border/30 p-3 space-y-1">
            <div className="text-primary font-semibold">AMODEI</div>
            <div className="text-muted-foreground">A "country of geniuses in a data center": AI smarter than a Nobel laureate across most fields. Target: <span className="text-amber-400">2027–2028.</span></div>
          </div>
          <div className="border border-border/30 p-3 space-y-1">
            <div className="text-primary font-semibold">HASSABIS / LEGG</div>
            <div className="text-muted-foreground">True general intelligence: few-shot learning, continuous learning, robust reasoning. Target: <span className="text-blue-400">2028–2029.</span></div>
          </div>
        </div>
      </section>

    </div>
  );
}
