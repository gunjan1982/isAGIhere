import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ShieldCheck, Users, Eye, TrendingUp, LogIn, Loader2,
  Calendar, UserCheck, BarChart2, Activity, RefreshCw, ExternalLink,
  Inbox, CheckCircle, XCircle, Mail, Send, FlaskConical,
  Plus, Save, Radio, MessageSquare, Star, Film
} from "lucide-react";
import { useState } from "react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface Overview {
  totalUsers: number;
  newLast7Days: number;
  newLast30Days: number;
  viewsToday: number;
  viewsLast7: number;
  viewsLast30: number;
  viewsTotal: number;
}

interface AdminUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
  username: string | null;
  createdAt: number;
  lastSignInAt: number | null;
}

interface PagesData {
  allTime: { path: string; views: number }[];
  last7: { path: string; views: number }[];
  daily: { day: string; views: string; sessions: string }[];
}

interface ContentPerson {
  id: number;
  name: string;
  role: string;
  organization: string | null;
  category: string;
  imageUrl: string | null;
  isSpotlight: boolean | null;
  youtubeChannelId: string | null;
  youtubeHandle: string | null;
}

interface ContentSource {
  id: number;
  name: string;
  type: string;
  description: string | null;
  url: string | null;
  host: string | null;
  bestFor: string | null;
  isHighSignal: boolean | null;
  youtubeChannelId: string | null;
  isInterviewChannel: boolean | null;
}

interface ContentCommunity {
  id: number;
  name: string;
  platform: string;
  memberCount: string | null;
  description: string | null;
  url: string | null;
  bestFor: string | null;
}

interface ContentOpsData {
  counts: {
    people: number;
    sources: number;
    communities: number;
    feedItems: number;
  };
  lastRefreshedAt: string | null;
  people: ContentPerson[];
  sources: ContentSource[];
  communities: ContentCommunity[];
  recentFeed: Array<{ id: number; title: string; sourceName: string | null; publishedAt: string | null }>;
}

const PAGE_LABELS: Record<string, string> = {
  "/": "Home",
  "/people": "People",
  "/feed": "Feed",
  "/learn": "Learn",
  "/sources": "Sources",
  "/communities": "Communities",
  "/agi": "Is AGI Here?",
  "/my-hub": "My Hub",
  "/analytics": "Analytics",
  "/admin": "Admin",
};

function pageLabel(path: string) {
  return PAGE_LABELS[path] ?? path;
}

function fmt(n: number) { return n.toLocaleString(); }

function timeAgo(ms: number | null): string {
  if (!ms) return "—";
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fmtDate(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function isoTimeAgo(value: string | null): string {
  if (!value) return "NO_SIGNAL_FOUND";
  return timeAgo(new Date(value).getTime());
}

async function adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "REQUEST_FAILED");
  return data;
}

function AdminInput({
  label, value, onChange, placeholder, type = "text"
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="space-y-1.5 block">
      <span className="text-[9px] font-mono tracking-widest text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-secondary/20 border border-border/50 px-3 py-2 text-xs font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50"
      />
    </label>
  );
}

function AdminSelect({
  label, value, onChange, options
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="space-y-1.5 block">
      <span className="text-[9px] font-mono tracking-widest text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-secondary/20 border border-border/50 px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:border-primary/50"
      >
        {options.map((option) => (
          <option key={option} value={option}>{option.toUpperCase()}</option>
        ))}
      </select>
    </label>
  );
}

function AdminToggle({
  label, checked, onChange, disabled
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 accent-primary"
      />
      {label}
    </label>
  );
}

function StatCard({
  label, value, sub, color = false
}: { label: string; value: number | string; sub?: string; color?: boolean }) {
  return (
    <div className="border border-border/50 bg-card p-5 space-y-1">
      <div className="text-[10px] font-mono tracking-widest text-muted-foreground">{label}</div>
      <div className={`text-3xl font-bold font-mono tabular-nums ${color ? "text-primary" : "text-foreground"}`}>
        {typeof value === "number" ? fmt(value) : value}
      </div>
      {sub && <div className="text-xs font-mono text-muted-foreground">{sub}</div>}
    </div>
  );
}

function MiniBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="text-foreground truncate max-w-[70%]">{label}</span>
        <span className="text-primary tabular-nums">{fmt(value)}</span>
      </div>
      <div className="h-1.5 bg-border/30 w-full">
        <div className="h-full bg-primary/70 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function SparkLine({ daily }: { daily: PagesData["daily"] }) {
  if (!daily || daily.length === 0) return null;
  const vals = daily.map(d => Number(d.views));
  const max = Math.max(...vals, 1);
  const W = 600; const H = 64;
  const padX = 8;
  const pts = vals.map((v, i) => {
    const x = padX + (i / Math.max(vals.length - 1, 1)) * (W - padX * 2);
    const y = H - 4 - ((v / max) * (H - 16));
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="border border-border/30 bg-secondary/10 p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" preserveAspectRatio="none">
        {[0.5].map(f => (
          <line key={f} x1={0} y1={H - 4 - f * (H - 16)} x2={W} y2={H - 4 - f * (H - 16)}
            stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
        ))}
        <polygon points={`${padX},${H} ${pts} ${W - padX},${H}`}
          fill="hsl(var(--primary))" fillOpacity="0.12" />
        <polyline points={pts} fill="none" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div className="flex justify-between mt-1 px-1">
        {[daily[0], daily[daily.length - 1]].filter(Boolean).map((d, i) => (
          <span key={i} className="text-[9px] font-mono text-muted-foreground">
            {new Date(d.day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        ))}
      </div>
    </div>
  );
}

function AdminDashboard() {
  const { data: overview, isLoading: ovLoading, refetch: refetchOverview, error: ovError } =
    useQuery<Overview>({
      queryKey: ["admin-overview"],
      queryFn: async () => {
        const res = await fetch(`${BASE}/api/admin/overview`, { credentials: "include" });
        if (res.status === 401) throw Object.assign(new Error("NOT_AUTHED"), { status: 401 });
        if (res.status === 403) throw Object.assign(new Error("OWNER_ONLY"), { status: 403 });
        if (!res.ok) throw new Error("Failed");
        return res.json();
      },
      refetchInterval: 60_000,
      retry: (_failureCount, error: any) => ![401, 403].includes(error?.status),
      retryDelay: 1500,
    });

  const isOwnerDenied = (ovError as any)?.status === 403;
  const isNotAuthed  = (ovError as any)?.status === 401;

  const { data: usersData, isLoading: usersLoading } =
    useQuery<{ users: AdminUser[]; total: number }>({
      queryKey: ["admin-users"],
      queryFn: async () => {
        const res = await fetch(`${BASE}/api/admin/users?limit=100`, { credentials: "include" });
        if (!res.ok) throw new Error("Failed");
        return res.json();
      },
      enabled: !isOwnerDenied && !isNotAuthed && !!overview,
      retry: 2,
    });

  const { data: pages, isLoading: pagesLoading } =
    useQuery<PagesData>({
      queryKey: ["admin-pages"],
      queryFn: async () => {
        const res = await fetch(`${BASE}/api/admin/pages`, { credentials: "include" });
        if (!res.ok) throw new Error("Failed");
        return res.json();
      },
      enabled: !isOwnerDenied && !isNotAuthed && !!overview,
      retry: 2,
    });

  const isLoading = ovLoading || (!!overview && (usersLoading || pagesLoading));

  // Not the owner
  if (isOwnerDenied) {
    return (
      <div className="border border-destructive/30 bg-destructive/5 p-12 flex flex-col items-center gap-4 text-center">
        <ShieldCheck className="h-12 w-12 text-destructive/40" />
        <div className="space-y-2">
          <p className="font-mono font-bold text-destructive">ACCESS_DENIED</p>
          <p className="text-sm text-muted-foreground font-mono">This panel is restricted to gunjan1982@gmail.com.</p>
        </div>
      </div>
    );
  }

  // Auth not ready yet — happens briefly after page load; retries automatically
  if (isNotAuthed) {
    return (
      <div className="border border-border/50 bg-secondary/10 p-12 flex flex-col items-center gap-6 text-center">
        <LogIn className="h-12 w-12 text-muted-foreground/30" />
        <div className="space-y-2">
          <p className="font-mono font-bold">SIGN_IN_REQUIRED</p>
          <p className="text-sm text-muted-foreground font-mono">Admin data is only visible after signing in as gunjan1982@gmail.com.</p>
        </div>
        <Link
          href="/sign-in"
          className="bg-primary text-primary-foreground font-mono text-sm px-5 py-2 hover:bg-primary/90 transition-colors"
        >
          SIGN_IN
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground font-mono gap-2">
        <Loader2 className="h-4 w-4 animate-spin" /> LOADING_ADMIN_DATA...
      </div>
    );
  }

  const maxAllTime = Math.max(...(pages?.allTime?.map(p => Number(p.views)) ?? [1]), 1);
  const maxLast7   = Math.max(...(pages?.last7?.map(p => Number(p.views)) ?? [1]), 1);

  return (
    <div className="space-y-10">

      {/* ── Overview stats ── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs font-bold tracking-widest text-primary border-b border-border/40 pb-1 flex-1 mr-4">
            OVERVIEW
          </h2>
          <button
            onClick={() => refetchOverview()}
            className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw className="h-3 w-3" /> REFRESH
          </button>
        </div>

        {/* Members */}
        <div>
          <p className="text-[9px] font-mono text-muted-foreground tracking-widest mb-2 flex items-center gap-1">
            <Users className="h-3 w-3" /> MEMBERS
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <StatCard label="TOTAL_MEMBERS" value={overview?.totalUsers ?? 0} sub="all time" color />
            <StatCard label="NEW_LAST_7_DAYS" value={overview?.newLast7Days ?? 0} sub="signups" />
            <StatCard label="NEW_LAST_30_DAYS" value={overview?.newLast30Days ?? 0} sub="signups" />
          </div>
        </div>

        {/* Traffic */}
        <div>
          <p className="text-[9px] font-mono text-muted-foreground tracking-widest mb-2 flex items-center gap-1">
            <Eye className="h-3 w-3" /> TRAFFIC
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="TODAY" value={overview?.viewsToday ?? 0} sub="page views" color />
            <StatCard label="LAST_7_DAYS" value={overview?.viewsLast7 ?? 0} sub="page views" />
            <StatCard label="LAST_30_DAYS" value={overview?.viewsLast30 ?? 0} sub="page views" />
            <StatCard label="ALL_TIME" value={overview?.viewsTotal ?? 0} sub="total views" />
          </div>
        </div>
      </section>

      {/* ── Daily activity sparkline ── */}
      {pages?.daily && pages.daily.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-mono text-xs font-bold tracking-widest text-primary border-b border-border/40 pb-1">
            DAILY_TRAFFIC — LAST_30_DAYS
          </h2>
          <SparkLine daily={pages.daily} />
        </section>
      )}

      {/* ── Members table ── */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs font-bold tracking-widest text-primary border-b border-border/40 pb-1">
          MEMBER_ROSTER — {usersData?.total ?? 0} TOTAL
        </h2>

        {!usersData?.users?.length ? (
          <div className="border border-border/30 p-8 text-center font-mono text-muted-foreground text-sm">
            NO_MEMBERS_YET — share the site to get your first signup.
          </div>
        ) : (
          <div className="border border-border/30 overflow-x-auto">
            <table className="w-full text-sm font-mono">
              <thead>
                <tr className="border-b border-border/30 bg-secondary/20">
                  <th className="text-left px-4 py-2.5 text-[10px] text-muted-foreground tracking-widest">USER</th>
                  <th className="text-left px-4 py-2.5 text-[10px] text-muted-foreground tracking-widest hidden md:table-cell">EMAIL</th>
                  <th className="text-left px-4 py-2.5 text-[10px] text-muted-foreground tracking-widest">JOINED</th>
                  <th className="text-left px-4 py-2.5 text-[10px] text-muted-foreground tracking-widest hidden sm:table-cell">LAST_SEEN</th>
                </tr>
              </thead>
              <tbody>
                {usersData.users.map((u, i) => {
                  const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || "—";
                  const initials = (u.firstName?.[0] ?? u.email?.[0] ?? "?").toUpperCase();
                  return (
                    <tr
                      key={u.id}
                      className={`border-b border-border/20 hover:bg-secondary/10 transition-colors ${i === 0 ? "bg-primary/5" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {u.imageUrl ? (
                            <img src={u.imageUrl} alt="" className="h-7 w-7 rounded-full object-cover flex-shrink-0" />
                          ) : (
                            <div className="h-7 w-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 text-[11px] text-primary font-bold">
                              {initials}
                            </div>
                          )}
                          <div>
                            <div className="text-foreground text-xs leading-tight">{name}</div>
                            {i === 0 && (
                              <div className="text-[9px] text-primary mt-0.5">FIRST_MEMBER</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs hidden md:table-cell">
                        {u.email ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {fmtDate(u.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs hidden sm:table-cell">
                        {timeAgo(u.lastSignInAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-[10px] font-mono text-muted-foreground">
          Full user management →{" "}
          <a
            href="https://dashboard.clerk.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline inline-flex items-center gap-1"
          >
            dashboard.clerk.com <ExternalLink className="h-3 w-3" />
          </a>
        </p>
      </section>

      {/* ── Top pages ── */}
      {pages && (
        <section className="space-y-6">
          <h2 className="font-mono text-xs font-bold tracking-widest text-primary border-b border-border/40 pb-1">
            TOP_PAGES
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <p className="text-[9px] font-mono text-muted-foreground tracking-widest flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> ALL_TIME
              </p>
              {pages.allTime.map(p => (
                <MiniBar key={p.path} value={Number(p.views)} max={maxAllTime}
                  label={`${pageLabel(p.path)}  (${p.path})`} />
              ))}
            </div>
            <div className="space-y-3">
              <p className="text-[9px] font-mono text-muted-foreground tracking-widest flex items-center gap-1">
                <Calendar className="h-3 w-3" /> LAST_7_DAYS
              </p>
              {pages.last7.length === 0 ? (
                <p className="text-xs font-mono text-muted-foreground">No data yet.</p>
              ) : (
                pages.last7.map(p => (
                  <MiniBar key={p.path} value={Number(p.views)} max={maxLast7}
                    label={`${pageLabel(p.path)}  (${p.path})`} />
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── Content Ops ── */}
      <ContentOpsPanel />

      {/* ── Weekly Digest ── */}
      <DigestPanel />

      {/* ── Submissions ── */}
      <SubmissionsPanel />

    </div>
  );
}

function ContentOpsPanel() {
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshingInterviews, setRefreshingInterviews] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [sourceForm, setSourceForm] = useState({
    name: "",
    type: "newsletter",
    url: "",
    description: "",
    host: "",
    bestFor: "",
    youtubeChannelId: "",
    isHighSignal: true,
    isInterviewChannel: false,
  });
  const [communityForm, setCommunityForm] = useState({
    name: "",
    platform: "reddit",
    url: "",
    memberCount: "",
    description: "",
    bestFor: "",
  });

  const { data, isLoading, refetch } = useQuery<ContentOpsData>({
    queryKey: ["admin-content"],
    queryFn: () => adminRequest<ContentOpsData>("/api/admin/content"),
  });

  async function refreshFeed() {
    setRefreshing(true);
    setMessage("");
    setError("");
    try {
      const result = await adminRequest<{ fetched: number; message: string }>("/api/admin/feed/refresh", { method: "POST" });
      setMessage(result.message);
      await Promise.all([refetch(), qc.invalidateQueries({ queryKey: ["admin-overview"] })]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "REFRESH_FAILED");
    } finally {
      setRefreshing(false);
    }
  }

  async function refreshInterviews() {
    setRefreshingInterviews(true);
    setMessage("");
    setError("");
    try {
      const result = await adminRequest<{ fetchedPeople: number; fetchedChannels: number; summarized: number }>("/api/admin/interviews/refresh", { method: "POST" });
      setMessage(`INTERVIEWS_REFRESHED — PEOPLE_${result.fetchedPeople} CHANNELS_${result.fetchedChannels} SUMMARIZED_${result.summarized}`);
      await refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "INTERVIEW_REFRESH_FAILED");
    } finally {
      setRefreshingInterviews(false);
    }
  }

  async function createSource() {
    setSavingId("source-new");
    setMessage("");
    setError("");
    try {
      await adminRequest("/api/admin/sources", {
        method: "POST",
        body: JSON.stringify(sourceForm),
      });
      setSourceForm({
        name: "",
        type: sourceForm.type,
        url: "",
        description: "",
        host: "",
        bestFor: "",
        youtubeChannelId: "",
        isHighSignal: true,
        isInterviewChannel: false,
      });
      setMessage("SOURCE_ADDED");
      await refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "SOURCE_CREATE_FAILED");
    } finally {
      setSavingId(null);
    }
  }

  async function createCommunity() {
    setSavingId("community-new");
    setMessage("");
    setError("");
    try {
      await adminRequest("/api/admin/communities", {
        method: "POST",
        body: JSON.stringify(communityForm),
      });
      setCommunityForm({
        name: "",
        platform: communityForm.platform,
        url: "",
        memberCount: "",
        description: "",
        bestFor: "",
      });
      setMessage("COMMUNITY_ADDED");
      await refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "COMMUNITY_CREATE_FAILED");
    } finally {
      setSavingId(null);
    }
  }

  async function patchSource(source: ContentSource, patch: Partial<ContentSource>) {
    setSavingId(`source-${source.id}`);
    setMessage("");
    setError("");
    try {
      await adminRequest(`/api/admin/sources/${source.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setMessage("SOURCE_UPDATED");
      await refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "SOURCE_UPDATE_FAILED");
    } finally {
      setSavingId(null);
    }
  }

  async function patchPerson(person: ContentPerson, patch: Partial<ContentPerson>) {
    setSavingId(`person-${person.id}`);
    setMessage("");
    setError("");
    try {
      await adminRequest(`/api/admin/people/${person.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setMessage("PERSON_UPDATED");
      await refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "PERSON_UPDATE_FAILED");
    } finally {
      setSavingId(null);
    }
  }

  async function patchCommunity(community: ContentCommunity, patch: Partial<ContentCommunity>) {
    setSavingId(`community-${community.id}`);
    setMessage("");
    setError("");
    try {
      await adminRequest(`/api/admin/communities/${community.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setMessage("COMMUNITY_UPDATED");
      await refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "COMMUNITY_UPDATE_FAILED");
    } finally {
      setSavingId(null);
    }
  }

  const highSignalSources = data?.sources.filter((source) => source.isHighSignal).slice(0, 8) ?? [];
  const youtubeSources = data?.sources.filter((source) => source.type === "youtube").slice(0, 8) ?? [];
  const spotlightPeople = data?.people.filter((person) => person.isSpotlight).slice(0, 8) ?? [];
  const recentCommunities = data?.communities.slice(0, 8) ?? [];

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/40 pb-2">
        <h2 className="font-mono text-xs font-bold tracking-widest text-primary flex items-center gap-2">
          <Activity className="h-3.5 w-3.5" /> CONTENT_OPS
        </h2>
        <button
          onClick={refreshFeed}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-mono bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-2 transition-colors disabled:opacity-40"
        >
          {refreshing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
          REFRESH_FEED_NOW
        </button>
        <button
          onClick={refreshInterviews}
          disabled={refreshingInterviews}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-mono border border-primary/40 text-primary hover:bg-primary/10 px-3 py-2 transition-colors disabled:opacity-40"
        >
          {refreshingInterviews ? <Loader2 className="h-3 w-3 animate-spin" /> : <Film className="h-3 w-3" />}
          REFRESH_INTERVIEWS_NOW
        </button>
      </div>

      {isLoading ? (
        <div className="border border-border/30 bg-secondary/10 p-6 text-sm font-mono text-muted-foreground flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" /> LOADING_CONTENT_OPS...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="PEOPLE" value={data?.counts.people ?? 0} />
            <StatCard label="SOURCES" value={data?.counts.sources ?? 0} />
            <StatCard label="COMMUNITIES" value={data?.counts.communities ?? 0} />
            <StatCard label="FEED_ITEMS" value={data?.counts.feedItems ?? 0} sub={`SYNC_${isoTimeAgo(data?.lastRefreshedAt ?? null)}`} color />
          </div>

          {(message || error) && (
            <div className={`border p-3 text-xs font-mono ${error ? "border-destructive/30 bg-destructive/5 text-destructive" : "border-green-500/30 bg-green-500/5 text-green-400"}`}>
              {error || message}
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="border border-border/40 bg-card p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-primary" />
                <h3 className="font-mono text-xs font-bold tracking-widest text-foreground">ADD_SOURCE</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <AdminInput label="NAME" value={sourceForm.name} onChange={(name) => setSourceForm((f) => ({ ...f, name }))} placeholder="New high-signal source" />
                <AdminSelect label="TYPE" value={sourceForm.type} onChange={(type) => setSourceForm((f) => ({ ...f, type }))} options={["newsletter", "podcast", "blog", "news_site", "youtube"]} />
                <AdminInput label="URL" value={sourceForm.url} onChange={(url) => setSourceForm((f) => ({ ...f, url }))} placeholder="https://..." />
                <AdminInput label="HOST" value={sourceForm.host} onChange={(host) => setSourceForm((f) => ({ ...f, host }))} />
                <AdminInput label="YOUTUBE_CHANNEL_ID" value={sourceForm.youtubeChannelId} onChange={(youtubeChannelId) => setSourceForm((f) => ({ ...f, youtubeChannelId }))} />
                <AdminInput label="DESCRIPTION" value={sourceForm.description} onChange={(description) => setSourceForm((f) => ({ ...f, description }))} />
                <div className="sm:col-span-2">
                  <AdminInput label="BEST_FOR" value={sourceForm.bestFor} onChange={(bestFor) => setSourceForm((f) => ({ ...f, bestFor }))} />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-4">
                  <AdminToggle label="HIGH_SIGNAL" checked={sourceForm.isHighSignal} onChange={(isHighSignal) => setSourceForm((f) => ({ ...f, isHighSignal }))} />
                  <AdminToggle label="INTERVIEW_CHANNEL" checked={sourceForm.isInterviewChannel} onChange={(isInterviewChannel) => setSourceForm((f) => ({ ...f, isInterviewChannel }))} />
                </div>
                <button
                  onClick={createSource}
                  disabled={savingId === "source-new" || !sourceForm.name.trim()}
                  className="inline-flex items-center gap-1.5 text-xs font-mono border border-primary/40 text-primary hover:bg-primary/10 px-3 py-2 transition-colors disabled:opacity-40"
                >
                  {savingId === "source-new" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                  SAVE_SOURCE
                </button>
              </div>
            </div>

            <div className="border border-border/40 bg-card p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-primary" />
                <h3 className="font-mono text-xs font-bold tracking-widest text-foreground">ADD_COMMUNITY</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <AdminInput label="NAME" value={communityForm.name} onChange={(name) => setCommunityForm((f) => ({ ...f, name }))} placeholder="r/..." />
                <AdminSelect label="PLATFORM" value={communityForm.platform} onChange={(platform) => setCommunityForm((f) => ({ ...f, platform }))} options={["reddit", "discord", "x", "community"]} />
                <AdminInput label="URL" value={communityForm.url} onChange={(url) => setCommunityForm((f) => ({ ...f, url }))} placeholder="https://..." />
                <AdminInput label="MEMBER_COUNT" value={communityForm.memberCount} onChange={(memberCount) => setCommunityForm((f) => ({ ...f, memberCount }))} placeholder="100K+" />
                <AdminInput label="DESCRIPTION" value={communityForm.description} onChange={(description) => setCommunityForm((f) => ({ ...f, description }))} />
                <AdminInput label="BEST_FOR" value={communityForm.bestFor} onChange={(bestFor) => setCommunityForm((f) => ({ ...f, bestFor }))} />
              </div>
              <div className="flex justify-end">
                <button
                  onClick={createCommunity}
                  disabled={savingId === "community-new" || !communityForm.name.trim()}
                  className="inline-flex items-center gap-1.5 text-xs font-mono border border-primary/40 text-primary hover:bg-primary/10 px-3 py-2 transition-colors disabled:opacity-40"
                >
                  {savingId === "community-new" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                  SAVE_COMMUNITY
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="border border-border/40 bg-card p-4 space-y-3">
              <h3 className="font-mono text-xs font-bold tracking-widest text-foreground flex items-center gap-2">
                <Radio className="h-3.5 w-3.5 text-primary" /> SOURCE_FLAGS
              </h3>
              {[...highSignalSources, ...youtubeSources.filter((source) => !highSignalSources.some((s) => s.id === source.id))].slice(0, 12).map((source) => (
                <div key={source.id} className="border border-border/30 bg-secondary/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold truncate">{source.name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground truncate">{source.type.toUpperCase()} {source.url ? `// ${source.url}` : ""}</div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <AdminToggle
                      label="HIGH_SIGNAL"
                      checked={!!source.isHighSignal}
                      disabled={savingId === `source-${source.id}`}
                      onChange={(isHighSignal) => patchSource(source, { isHighSignal })}
                    />
                    <AdminToggle
                      label="INTERVIEW"
                      checked={!!source.isInterviewChannel}
                      disabled={savingId === `source-${source.id}`}
                      onChange={(isInterviewChannel) => patchSource(source, { isInterviewChannel })}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="border border-border/40 bg-card p-4 space-y-3">
              <h3 className="font-mono text-xs font-bold tracking-widest text-foreground flex items-center gap-2">
                <Star className="h-3.5 w-3.5 text-primary" /> PEOPLE_SPOTLIGHT
              </h3>
              {(data?.people.slice(0, 18) ?? []).map((person) => (
                <div key={person.id} className="border border-border/30 bg-secondary/10 p-3 grid grid-cols-1 md:grid-cols-[1fr_150px_120px] gap-3 items-center">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold truncate">{person.name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground truncate">{person.category.toUpperCase()} // {person.organization ?? "INDEPENDENT"}</div>
                  </div>
                  <input
                    key={`${person.id}-${person.youtubeChannelId ?? ""}`}
                    defaultValue={person.youtubeChannelId ?? ""}
                    placeholder="YOUTUBE_CHANNEL_ID"
                    onBlur={(e) => {
                      if (e.target.value !== (person.youtubeChannelId ?? "")) {
                        patchPerson(person, { youtubeChannelId: e.target.value });
                      }
                    }}
                    disabled={savingId === `person-${person.id}`}
                    className="bg-secondary/20 border border-border/50 px-2 py-1.5 text-[10px] font-mono focus:outline-none focus:border-primary/50 disabled:opacity-40"
                  />
                  <AdminToggle
                    label="SPOTLIGHT"
                    checked={!!person.isSpotlight}
                    disabled={savingId === `person-${person.id}`}
                    onChange={(isSpotlight) => patchPerson(person, { isSpotlight })}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="border border-border/40 bg-card p-4 space-y-3">
              <h3 className="font-mono text-xs font-bold tracking-widest text-foreground flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5 text-primary" /> COMMUNITIES
              </h3>
              {recentCommunities.map((community) => (
                <div key={community.id} className="border border-border/30 bg-secondary/10 p-3 grid grid-cols-1 md:grid-cols-[1fr_140px] gap-3 items-center">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold truncate">{community.name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground truncate">{community.platform.toUpperCase()} // {community.memberCount ?? "NO_SIGNAL_FOUND"}</div>
                  </div>
                  <AdminSelect
                    label="PLATFORM"
                    value={community.platform}
                    onChange={(platform) => patchCommunity(community, { platform })}
                    options={["reddit", "discord", "x", "community"]}
                  />
                </div>
              ))}
            </div>

            <div className="border border-border/40 bg-card p-4 space-y-3">
              <h3 className="font-mono text-xs font-bold tracking-widest text-foreground flex items-center gap-2">
                <Film className="h-3.5 w-3.5 text-primary" /> RECENT_FEED
              </h3>
              {(data?.recentFeed.length ?? 0) === 0 ? (
                <div className="border border-border/30 bg-secondary/10 p-5 text-center text-xs font-mono text-muted-foreground">
                  NO_SIGNAL_FOUND
                </div>
              ) : (
                data?.recentFeed.map((item) => (
                  <div key={item.id} className="border border-border/30 bg-secondary/10 p-3">
                    <div className="font-mono text-xs font-bold line-clamp-1">{item.title}</div>
                    <div className="text-[10px] font-mono text-muted-foreground mt-1">
                      {item.sourceName ?? "UNKNOWN_SOURCE"} // {isoTimeAgo(item.publishedAt)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function DigestPanel() {
  const [sending, setSending] = useState<"test" | "all" | null>(null);
  const [result, setResult] = useState<{ sent?: number; errors?: number; total?: number; to?: string; message?: string } | null>(null);
  const [error, setError] = useState("");

  const { data: preview } = useQuery({
    queryKey: ["digest-preview"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/digest/preview`, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
  });

  async function send(type: "test" | "all") {
    setSending(type);
    setResult(null);
    setError("");
    try {
      const res = await fetch(`${BASE}/api/digest/send${type === "test" ? "-test" : ""}`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Failed"); return; }
      setResult(data);
    } catch {
      setError("Network error");
    } finally {
      setSending(null);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="font-mono text-xs font-bold tracking-widest text-primary border-b border-border/40 pb-1 flex items-center gap-2">
        <Mail className="h-3.5 w-3.5" /> WEEKLY_DIGEST
      </h2>

      {preview && (
        <div className="grid grid-cols-3 gap-3">
          <div className="border border-border/50 bg-card p-3 text-center space-y-1">
            <p className="text-xl font-bold font-mono text-primary">{preview.stats?.totalStories ?? 0}</p>
            <p className="text-[9px] font-mono text-muted-foreground tracking-wider">STORIES_THIS_WEEK</p>
          </div>
          <div className="border border-border/50 bg-card p-3 text-center space-y-1">
            <p className="text-xl font-bold font-mono text-primary">{preview.stats?.sourcesActive ?? 0}</p>
            <p className="text-[9px] font-mono text-muted-foreground tracking-wider">SOURCES_ACTIVE</p>
          </div>
          <div className="border border-border/50 bg-card p-3 text-center space-y-1">
            <p className="text-xl font-bold font-mono text-primary">{preview.topStories?.length ?? 0}</p>
            <p className="text-[9px] font-mono text-muted-foreground tracking-wider">TOP_STORIES</p>
          </div>
        </div>
      )}

      {preview?.weekLabel && (
        <p className="text-xs font-mono text-muted-foreground">
          Digest period: <span className="text-foreground">{preview.weekLabel}</span>
        </p>
      )}

      {result && (
        <div className="border border-green-500/30 bg-green-500/5 p-3 text-xs font-mono text-green-400 space-y-1">
          <p>✓ DIGEST_SENT</p>
          {result.sent !== undefined && <p>Sent: {result.sent} · Errors: {result.errors ?? 0} · Total subscribers: {result.total ?? result.sent}</p>}
          {result.to && <p>Test sent to: {result.to}</p>}
          {result.message && <p>{result.message}</p>}
        </div>
      )}
      {error && <p className="text-xs font-mono text-destructive">{error}</p>}

      <div className="flex gap-3">
        <button
          onClick={() => send("test")}
          disabled={!!sending}
          className="flex items-center gap-1.5 text-xs font-mono border border-border/50 hover:border-primary/40 text-muted-foreground hover:text-primary px-3 py-2 transition-colors disabled:opacity-40"
        >
          {sending === "test" ? <Loader2 className="h-3 w-3 animate-spin" /> : <FlaskConical className="h-3 w-3" />}
          SEND_TEST_TO_ME
        </button>
        <button
          onClick={() => send("all")}
          disabled={!!sending}
          className="flex items-center gap-1.5 text-xs font-mono bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-2 transition-colors disabled:opacity-40"
        >
          {sending === "all" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
          SEND_TO_ALL_FOLLOWERS
        </button>
      </div>
      <p className="text-[10px] font-mono text-muted-foreground/60">Digest is sent to all users who follow at least one person or source</p>
    </section>
  );
}

function SubmissionsPanel() {
  const { data: submissions, refetch, isLoading } = useQuery({
    queryKey: ["admin-submissions"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/submissions`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json() as Promise<Array<{ id: number; type: string; name: string; url?: string; description?: string; submitterEmail?: string; status: string; createdAt: string }>>;
    },
  });
  const [updating, setUpdating] = useState<number | null>(null);

  async function update(id: number, status: "approved" | "rejected") {
    setUpdating(id);
    try {
      await fetch(`${BASE}/api/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      await refetch();
    } finally {
      setUpdating(null);
    }
  }

  const pending = submissions?.filter(s => s.status === "pending") ?? [];
  const rest = submissions?.filter(s => s.status !== "pending") ?? [];

  return (
    <section className="space-y-4">
      <h2 className="font-mono text-xs font-bold tracking-widest text-primary border-b border-border/40 pb-1 flex items-center gap-2">
        <Inbox className="h-3.5 w-3.5" /> SUBMISSIONS
        {pending.length > 0 && (
          <span className="ml-auto text-[9px] bg-primary text-primary-foreground px-1.5 py-0.5 font-mono font-bold">
            {pending.length} PENDING
          </span>
        )}
      </h2>

      {isLoading ? (
        <p className="text-xs font-mono text-muted-foreground animate-pulse">Loading...</p>
      ) : pending.length === 0 && rest.length === 0 ? (
        <p className="text-xs font-mono text-muted-foreground border border-border/30 p-4 text-center">No submissions yet.</p>
      ) : (
        <div className="space-y-2">
          {[...pending, ...rest].map(s => (
            <div key={s.id} className={`border p-3 flex flex-col gap-1 ${s.status === "pending" ? "border-primary/30 bg-primary/5" : s.status === "approved" ? "border-green-500/20 bg-green-500/5" : "border-border/30 bg-secondary/10 opacity-60"}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono uppercase border border-border/50 px-1.5 py-0.5 text-muted-foreground">{s.type}</span>
                  <span className="font-bold text-sm">{s.name}</span>
                  {s.url && (
                    <a href={s.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {s.status === "pending" && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => update(s.id, "approved")}
                      disabled={updating === s.id}
                      className="flex items-center gap-1 text-[10px] font-mono text-green-400 hover:text-green-300 border border-green-500/30 hover:border-green-500/60 px-2 py-1 transition-colors disabled:opacity-40"
                    >
                      <CheckCircle className="h-3 w-3" /> APPROVE
                    </button>
                    <button
                      onClick={() => update(s.id, "rejected")}
                      disabled={updating === s.id}
                      className="flex items-center gap-1 text-[10px] font-mono text-destructive/80 hover:text-destructive border border-destructive/30 hover:border-destructive/60 px-2 py-1 transition-colors disabled:opacity-40"
                    >
                      <XCircle className="h-3 w-3" /> REJECT
                    </button>
                  </div>
                )}
                {s.status !== "pending" && (
                  <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 ${s.status === "approved" ? "text-green-400 border border-green-500/30" : "text-muted-foreground border border-border/30"}`}>
                    {s.status}
                  </span>
                )}
              </div>
              {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
              {s.submitterEmail && <p className="text-[10px] font-mono text-muted-foreground/60">from: {s.submitterEmail}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function Admin() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col gap-2 border-b border-border/50 pb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold font-mono flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-primary" />
            /admin
          </h1>
          <span className="text-[10px] font-mono text-primary border border-primary/30 bg-primary/10 px-2 py-0.5 tracking-widest">
            OWNER_ONLY
          </span>
        </div>
        <p className="text-muted-foreground font-mono text-sm">
          SITE_CONTROL_PANEL — members, traffic, and page performance.
        </p>
      </div>

      <AdminDashboard />
    </div>
  );
}
