import { useState } from "react";

export type JourneyTag = { label: string; hl?: boolean };

export interface JourneyTool {
  tool: string;
  ctool: string;
  cmd?: string;
  tags: JourneyTag[];
}

export const JOURNEY_LEVELS: { id: string; badge: string; label: string; sub: string; tools: JourneyTool[] }[] = [
  {
    id: "beginner",
    badge: "🟢",
    label: "BEGINNER",
    sub: "First Contact",
    tools: [
      { tool: "ChatGPT.com / Claude.ai",    ctool: "Also: Gemini Canvas, Pomelli, Perplexity",             tags: [{ label: "chatgpt.com" }, { label: "claude.ai" }, { label: "perplexity.ai" }] },
      { tool: "Jan.ai desktop",             ctool: "Install once, switch GPT-4/Claude in one window",       tags: [{ label: "Jan.ai" }, { label: "AnythingLLM" }] },
      { tool: "LibreChat (Docker)",          ctool: "",                    cmd: "docker run librechat/librechat", tags: [{ label: "LibreChat" }, { label: "OpenWebUI" }] },
      { tool: "aichat",                     ctool: "— ask anything",      cmd: "brew install aichat",            tags: [{ label: "aichat" }] },
      { tool: "GitHub Copilot free",        ctool: "Enable in VS Code — inline autocomplete",               tags: [{ label: "GitHub Copilot" }, { label: "VS Code" }] },
      { tool: "OpenAI Playground",          ctool: "Browser sandbox, no code needed yet",                   tags: [{ label: "AI Studio" }, { label: "Playground" }] },
    ],
  },
  {
    id: "basic",
    badge: "🔵",
    label: "BASIC",
    sub: "Configure & Point",
    tools: [
      { tool: "Claude — PDFs / files",      ctool: "Upload docs, analyse spreadsheets, AI Studio Build",   tags: [{ label: "Claude" }, { label: "ChatGPT ADA" }] },
      { tool: "AnythingLLM multi-API",      ctool: "Connect OpenAI + Anthropic + HF keys in one dashboard", tags: [{ label: "OpenRouter", hl: true }, { label: "AnythingLLM" }] },
      { tool: "OpenWebUI + Ollama",         ctool: "— private local model", cmd: "ollama pull llama3.3",   tags: [{ label: "Ollama" }, { label: "OpenWebUI" }] },
      { tool: "mods / sgpt",                ctool: "",   cmd: 'cat error.log | mods "fix this"',            tags: [{ label: "mods" }, { label: "sgpt" }] },
      { tool: "Cursor / Windsurf",          ctool: "AI-first IDE — chat sidebar + multi-file edits",        tags: [{ label: "Cursor" }, { label: "Windsurf" }] },
      { tool: "OpenAI SDK scripts",         ctool: "Copy Hello World from docs, run in terminal",           tags: [{ label: "openai SDK" }, { label: "anthropic SDK" }] },
    ],
  },
  {
    id: "intermediate",
    badge: "🟡",
    label: "INTERMEDIATE",
    sub: "Customise & Automate",
    tools: [
      { tool: "ChatGPT Plus / Custom GPTs", ctool: "Create GPTs for reusable workflows; Gemini Canvas",    tags: [{ label: "Custom GPTs" }, { label: "Gemini Canvas" }] },
      { tool: "LM Studio local+cloud",      ctool: "Local fallback → cloud. HF Spaces omnibus",            tags: [{ label: "LM Studio" }, { label: "OpenRouter", hl: true }, { label: "HF Spaces" }] },
      { tool: "n8n + Ollama workflows",     ctool: "Visual AI automation — email → summarise → CRM",       tags: [{ label: "n8n" }, { label: "Jan.ai" }] },
      { tool: "sgpt + shell aliases",       ctool: "",   cmd: "alias explain-error='cat $1 | sgpt fix'",   tags: [{ label: "sgpt" }, { label: "Claude Code" }] },
      { tool: "Windsurf Cascade agent",     ctool: "Agentic multi-file edits; Antigravity early access",   tags: [{ label: "Windsurf" }, { label: "Antigravity" }] },
      { tool: "LangChain / HF Transformers", ctool: "Chains, batch jobs, RAG basics in code",              tags: [{ label: "LangChain", hl: true }, { label: "HF Transformers" }, { label: "OpenRouter SDK", hl: true }] },
    ],
  },
  {
    id: "advanced",
    badge: "🟠",
    label: "ADVANCED",
    sub: "Orchestrated Systems",
    tools: [
      { tool: "Perplexity Pro",             ctool: "Deep cited research; multimodal chains; Zapier+AI",    tags: [{ label: "Perplexity Pro" }, { label: "Zapier AI" }] },
      { tool: "n8n orchestration",          ctool: "Multi-model branching; LibreChat + multiple endpoints", tags: [{ label: "n8n" }, { label: "LibreChat" }, { label: "Dify" }, { label: "OpenRouter", hl: true }] },
      { tool: "Ollama GPU acceleration",    ctool: "Home server / cloud VM; vLLM start; fine-tuned models", tags: [{ label: "Ollama GPU" }, { label: "vLLM" }] },
      { tool: "Claude Code CLI",            ctool: "Repo-wide edits; sgpt + Git hooks; auto-commit",       tags: [{ label: "Claude Code" }, { label: "Git hooks" }] },
      { tool: "Cursor agents + Zed",        ctool: "Custom extensions; Antigravity multi-agent browser testing", tags: [{ label: "Cursor agents" }, { label: "Zed" }, { label: "Antigravity" }] },
      { tool: "RAG + OpenRouter",           ctool: "Vector DB + retrieval; LangChain agents; model routing", tags: [{ label: "RAG", hl: true }, { label: "OpenRouter API", hl: true }, { label: "LangChain agents", hl: true }, { label: "Chroma/Pinecone" }] },
    ],
  },
  {
    id: "expert",
    badge: "🔴",
    label: "EXPERT",
    sub: "Production-Grade",
    tools: [
      { tool: "Perplexity Computer",        ctool: "Multi-agent enterprise; autonomous computer use",      tags: [{ label: "ChatGPT Enterprise" }, { label: "Claude APIs" }] },
      { tool: "n8n Enterprise / LiteLLM",   ctool: "Load-balanced gateway; LiteLLM proxy for 100+ models", tags: [{ label: "LiteLLM" }, { label: "n8n Enterprise" }] },
      { tool: "vLLM / Ray Serve",           ctool: "Distributed GPU inference; fine-tuned model serving",  tags: [{ label: "vLLM" }, { label: "Ray Serve" }, { label: "LoRA fine-tune", hl: true }] },
      { tool: "Custom CLI + MCP server",    ctool: "Build your own MCP server; agentic terminal pipelines", tags: [{ label: "MCP", hl: true }, { label: "Custom CLI" }] },
      { tool: "Proprietary IDE plugins",    ctool: "Fine-tuned model integration; team-wide agent workflows", tags: [{ label: "Custom plugin" }, { label: "MCP server", hl: true }] },
      { tool: "FastAPI gateway + LLMOps",   ctool: "CrewAI / LangGraph agents; Langfuse monitoring; Guardrails", tags: [{ label: "CrewAI", hl: true }, { label: "LangGraph", hl: true }, { label: "Langfuse", hl: true }, { label: "Guardrails AI", hl: true }] },
    ],
  },
];

export const JOURNEY_COLS = [
  { id: "web",      label: "Web / App",      sub: "Browser & mobile" },
  { id: "omnibus",  label: "Omnibus",         sub: "Multi-model clients" },
  { id: "self",     label: "Self-Hosted",     sub: "Your own infra" },
  { id: "terminal", label: "Terminal / CLI",  sub: "Shell agents" },
  { id: "dev",      label: "Dev Tools",       sub: "IDE-embedded AI" },
  { id: "code",     label: "Own Code",        sub: "Programmatic API" },
] as const;

export const COL_DESCRIPTIONS: Record<string, string> = {
  web:      "The browser-first path — no install, no config. ChatGPT, Claude, and Gemini web UIs get you running in seconds. As you level up you layer in web-based agent runners and enterprise portals.",
  omnibus:  "Multi-model clients let you switch between GPT-4o, Claude, Gemini and others without juggling browser tabs. Tools like Jan.ai and AnythingLLM act as your AI command centre.",
  self:     "Host your own LLM stack — full data privacy, no per-token API costs. Starts with LibreChat on Docker and scales to GPU-accelerated local inference with Ollama or vLLM.",
  terminal: "Talk to AI from the shell. Begin with aichat or mods, graduate to Claude Code CLI, and eventually build a Custom CLI + MCP server for pipelines that run without a browser.",
  dev:      "AI baked directly into your IDE. GitHub Copilot free is the entry point; Cursor agents, Windsurf Cascade, and proprietary IDE plugins define the advanced and expert tiers.",
  code:     "Full programmatic control via API. Write scripts calling GPT-4o or Claude directly, build RAG pipelines with OpenRouter, and run your own FastAPI gateway with monitoring.",
};

const LEVEL_TO_ROW: Record<string, string> = {
  beginner:     "beginner",
  intermediate: "intermediate",
  advanced:     "advanced",
  expert:       "expert",
};

const ROW_BADGE_CLASS: Record<string, string> = {
  beginner:     "text-emerald-400 border-emerald-500/50",
  basic:        "text-sky-400 border-sky-500/50",
  intermediate: "text-yellow-400 border-yellow-500/50",
  advanced:     "text-orange-400 border-orange-500/50",
  expert:       "text-red-400 border-red-500/50",
};

export interface JourneySelection {
  level: string;
  useCase: string;
  highlight: string;
}

export function JourneyGrid({ userLevel, showApplyButton }: { userLevel?: string; showApplyButton?: boolean }) {
  const activeRowId = userLevel ? (LEVEL_TO_ROW[userLevel] ?? null) : null;
  const [selectedCell, setSelectedCell] = useState<{ rowId: string; colId: string; tool: string; desc: string } | null>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(activeRowId);
  const [selectedColId, setSelectedColId] = useState<string | null>(null);
  const [currentSelection, setCurrentSelection] = useState<JourneySelection>({ level: userLevel ?? "beginner", useCase: "Research", highlight: "" });

  const onCellSelect = (rowId: string, colId: string, tool: string, desc: string) => {
    setSelectedCell({ rowId, colId, tool, desc });
    setSelectedColId(null);
    setSelectedRowId(rowId);
    setCurrentSelection({
      level: rowId,
      useCase: colId === "code" || colId === "dev" ? "Coding" : colId === "terminal" ? "Automation" : "Research",
      highlight: tool,
    });
  };

  const onColClick = (colId: string) => {
    setSelectedColId((prev) => (prev === colId ? null : colId));
    setSelectedCell(null);
  };

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-none border border-border/30">
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr className="border-b border-border/40 bg-card/60">
              <th className="w-[130px] p-3 text-left">
                <p className="text-[10px] font-mono font-bold tracking-wider uppercase text-muted-foreground/50">LEVEL</p>
              </th>
              {JOURNEY_COLS.map((col, colIdx) => (
                <th
                  key={col.id}
                  onClick={() => onColClick(col.id)}
                  className={`p-3 text-left border-l cursor-pointer transition-colors select-none ${
                    selectedColId === col.id
                      ? "border-primary/40 bg-primary/20"
                      : "border-border/30 hover:bg-white/5"
                  }`}
                >
                  <p className="text-[9px] font-mono text-muted-foreground/40 mb-0.5">{colIdx + 1}.</p>
                  <p className={`text-[11px] font-mono font-bold tracking-wider uppercase ${selectedColId === col.id ? "text-primary" : "text-foreground/70"}`}>{col.label}</p>
                  <p className="text-[10px] font-mono text-muted-foreground/50">{col.sub}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {JOURNEY_LEVELS.map((level, rowIdx) => {
              const isActive = level.id === activeRowId;
              const isAbove = activeRowId
                ? JOURNEY_LEVELS.findIndex((l) => l.id === activeRowId) > rowIdx
                : false;

              return (
                <tr
                  key={level.id}
                  className={`border-b border-border/20 transition-colors ${
                    selectedRowId === level.id
                      ? "bg-primary/10"
                      : isActive
                      ? "bg-primary/5"
                      : isAbove
                      ? "bg-card/10 opacity-50"
                      : "bg-card/20"
                  }`}
                >
                  <td className={`py-4 px-3 align-top border-r border-border/30 ${isActive ? "border-r-primary/30" : ""}`}>
                    <button
                      type="button"
                      onClick={() => setSelectedRowId(level.id === selectedRowId ? null : level.id)}
                      className={`inline-flex flex-col border px-2 py-1.5 w-full ${
                        selectedRowId === level.id || isActive
                          ? "border-primary/60 bg-primary/10"
                          : `${ROW_BADGE_CLASS[level.id]} bg-transparent`
                      }`}
                    >
                        <span className={`text-[11px] font-mono font-bold tracking-widest ${selectedRowId === level.id || isActive ? "text-primary" : ROW_BADGE_CLASS[level.id].split(" ")[0]}`}>
                        {level.badge} {level.label}
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground/60 mt-0.5">{level.sub}</span>
                    </button>
                    {isActive && (
                      <p className="mt-1.5 text-[10px] font-mono text-primary tracking-widest animate-pulse">▶ YOU_ARE_HERE</p>
                    )}
                  </td>

                  {level.tools.map(({ tool, ctool, cmd, tags }: JourneyTool, colIdx) => {
                    const isColSelected = selectedColId === JOURNEY_COLS[colIdx].id;
                    const isCellSelected = selectedCell?.rowId === level.id && selectedCell.colId === JOURNEY_COLS[colIdx].id;
                    return (
                      <td
                        key={colIdx}
                        onClick={() => onCellSelect(level.id, JOURNEY_COLS[colIdx].id, tool, ctool)}
                        className={`py-4 px-3 align-top border-l cursor-pointer transition-colors ${
                          isCellSelected
                            ? "border-primary/40 bg-primary/15"
                            : isColSelected
                            ? "border-primary/30 bg-primary/10"
                            : isActive
                            ? "border-primary/20 hover:bg-white/5"
                            : "border-border/20 hover:bg-white/5"
                        }`}
                      >
                        <p className={`text-[13px] font-mono font-bold leading-snug mb-2 ${isCellSelected ? "text-primary" : isColSelected ? "text-foreground" : "text-foreground/90"}`}>
                          {tool}
                        </p>
                        {cmd && (
                          <p className="text-[10px] font-mono text-primary/70 bg-primary/5 border border-primary/20 px-1.5 py-0.5 mb-2 truncate">
                            {cmd}
                          </p>
                        )}
                        {ctool && (
                          <p className="text-[11px] font-mono text-muted-foreground/70 leading-relaxed mb-2">
                            {ctool}
                          </p>
                        )}
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {tags.map(({ label, hl }) => (
                              <span
                                key={label}
                                className={`text-[9px] font-mono px-1.5 py-0.5 border tracking-wide ${
                                  hl
                                    ? "border-primary/40 bg-primary/10 text-primary"
                                    : "border-border/40 bg-secondary/40 text-muted-foreground/60"
                                }`}
                              >
                                {label}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-[9px] font-mono text-muted-foreground/40 text-center pt-1">
        Click any cell for a description · Click a row badge to highlight a level · Click a column header to explore an access mode
      </p>

      {selectedColId && !selectedCell && (
        <div className="border border-primary/30 bg-primary/5 p-3 font-mono">
          <div className="text-[10px] text-primary uppercase tracking-widest font-bold">
            Column · {JOURNEY_COLS.find((c) => c.id === selectedColId)?.label}
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground/80 leading-relaxed">
            {COL_DESCRIPTIONS[selectedColId]}
          </p>
        </div>
      )}

      {selectedCell && (
        <div className="border border-border/40 bg-card/40 p-3 font-mono">
          <div className="text-[10px] text-muted-foreground uppercase tracking-widest">
            {JOURNEY_LEVELS.find((r) => r.id === selectedCell.rowId)?.label} · {JOURNEY_COLS.find((c) => c.id === selectedCell.colId)?.label}
          </div>
          <div className="mt-1 text-sm font-bold text-foreground">{selectedCell.tool}</div>
          <p className="mt-1 text-[11px] text-muted-foreground/80 leading-relaxed">{selectedCell.desc}</p>
        </div>
      )}

      {showApplyButton && (
        <div className="border border-border/30 bg-card/30 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono tracking-widest text-muted-foreground uppercase">Quick sync</div>
              <div className="text-sm font-mono text-foreground">Use the selection to set your profile level</div>
            </div>
            <button
              type="button"
              className="text-[11px] font-mono text-primary border border-primary/30 px-3 py-1.5 hover:bg-primary/10 transition-colors"
              onClick={() => window.dispatchEvent(new CustomEvent("journey:apply-selection", { detail: currentSelection }))}
            >
              APPLY_TO_PROFILE →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
