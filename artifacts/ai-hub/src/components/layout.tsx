import { Link, useLocation } from "wouter";
import { ReactNode, useState, useEffect, useRef } from "react";
import { Users, Radio, MessageSquare, Terminal, Activity, BrainCircuit, BookOpen, LogIn, LogOut, User, ChevronDown, LayoutDashboard, BarChart2, ShieldCheck, Search, Film, Moon, Sun } from "lucide-react";
import { PREDICTIONS, computeComposite } from "@/lib/agi";
import { useUser, useClerk, Show } from "@clerk/react";
import { useTheme } from "next-themes";
import { SignupNudge } from "./signup-nudge";
import { usePageTracking } from "@/lib/useAnalytics";

function useAgiCountdown() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const compositeDays = computeComposite(PREDICTIONS, midnight);
  const targetMs = midnight.getTime() + compositeDays * 24 * 60 * 60 * 1000;
  const diffMs = Math.max(0, targetMs - now.getTime());

  const totalSecs = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSecs / 86400);
  const hours = Math.floor((totalSecs % 86400) / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  const pad = (n: number, len = 2) => String(n).padStart(len, "0");
  return `${pad(days, 3)}:${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

function UserMenu() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  if (!isLoaded) return null;

  return (
    <>
      <Show when="signed-out">
        <Link
          href="/sign-in"
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-mono font-medium border border-border/60 text-muted-foreground hover:text-foreground hover:border-border transition-all"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">SIGN_IN</span>
        </Link>
      </Show>

      <Show when="signed-in">
        <div className="relative" ref={ref}>
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 px-2.5 py-1.5 border border-border/50 bg-secondary/20 hover:border-border/80 hover:bg-secondary/40 transition-all"
          >
            {user?.imageUrl ? (
              <img src={user.imageUrl} alt="" className="h-5 w-5 rounded-full object-cover" />
            ) : (
              <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center">
                <User className="h-3 w-3 text-primary" />
              </div>
            )}
            <span className="hidden sm:block font-mono text-xs text-foreground max-w-[100px] truncate">
              {user?.firstName || user?.username || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "USER"}
            </span>
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-1 w-52 border border-border/70 bg-background shadow-lg z-50 py-1">
              <div className="px-3 py-2 border-b border-border/40">
                <div className="text-xs font-mono text-muted-foreground truncate">
                  {user?.emailAddresses?.[0]?.emailAddress}
                </div>
              </div>
              <Link
                href="/my-hub"
                onClick={() => setOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm font-mono text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                MY_HUB
              </Link>
              <Link
                href="/analytics"
                onClick={() => setOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm font-mono text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
              >
                <BarChart2 className="h-3.5 w-3.5" />
                ANALYTICS
              </Link>
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm font-mono text-primary/80 hover:text-primary hover:bg-primary/10 transition-colors border-t border-border/30"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                ADMIN_PANEL
              </Link>
              <button
                onClick={() => { setOpen(false); signOut({ redirectUrl: "/" }); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm font-mono text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                SIGN_OUT
              </button>
            </div>
          )}
        </div>
      </Show>
    </>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="flex h-8 w-8 items-center justify-center border border-border/50 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
      title={label}
      aria-label={label}
    >
      {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
    </button>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const countdown = useAgiCountdown();
  usePageTracking();

  const navItems = [
    { href: "/", label: "Hub", icon: Terminal },
    { href: "/agi", label: "Is AGI Here?", icon: BrainCircuit, highlight: true },
    { href: "/people", label: "People", icon: Users },
    { href: "/my-journey", label: "My Journey", icon: ShieldCheck },
    { href: "/feed", label: "Feed", icon: Activity },
    { href: "/learn", label: "Learn", icon: BookOpen },
    { href: "/sources", label: "Sources", icon: Radio },
    { href: "/communities", label: "Communities", icon: MessageSquare },
    { href: "/interviews", label: "Interviews", icon: Film },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary selection:text-primary-foreground">
      <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center justify-between px-4 md:px-8">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 group">
              <img
                src="/logo.png"
                alt="AI Water Cooler"
                className="h-8 w-8 object-contain group-hover:scale-105 transition-transform"
              />
              <span className="font-mono font-bold tracking-tight text-lg">AI_WATER_COOLER</span>
            </Link>
            
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                const isHighlight = (item as { highlight?: boolean }).highlight;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium transition-all ${
                      isActive
                        ? "text-primary bg-primary/10 border border-primary/20"
                        : isHighlight
                        ? "text-primary border border-primary/40 bg-primary/5 hover:bg-primary/15"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                    {isHighlight && !isActive && (
                      <span className="relative flex h-1.5 w-1.5 ml-0.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
          
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className={`flex items-center gap-1.5 border px-3 py-1.5 text-sm font-mono font-medium transition-all ${
                location.startsWith("/admin")
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border/50 text-muted-foreground hover:border-primary/50 hover:text-primary"
              }`}
              title="Admin panel"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">ADMIN</span>
            </Link>
            <Link
              href="/search"
              className="flex items-center justify-center w-8 h-8 border border-border/50 text-muted-foreground hover:text-primary hover:border-primary/50 transition-colors"
              title="Search"
            >
              <Search className="h-3.5 w-3.5" />
            </Link>
            <ThemeToggle />
            <Link
              href="/agi"
              className="group flex items-center gap-2 border border-primary/40 bg-primary/5 hover:bg-primary/15 hover:border-primary/70 px-3 py-1.5 transition-all"
              title="Is AGI Here? — click to see the tracker"
            >
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
              </span>
              <span className="hidden sm:block text-[10px] font-mono text-muted-foreground group-hover:text-primary transition-colors tracking-wide">AGI_IN</span>
              <span className="font-mono text-xs font-bold text-primary tabular-nums tracking-wider">{countdown}</span>
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>
      
      <SignupNudge />

      {/* Mobile Nav */}
      <div className="md:hidden border-b border-border/50 bg-secondary/20">
        <div className="flex overflow-x-auto p-2 gap-2">
          {navItems.map((item) => {
             const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
             return (
               <Link
                 key={item.href}
                 href={item.href}
                 className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium shrink-0 ${
                   isActive
                     ? "text-primary bg-primary/10 border border-primary/20"
                     : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                 }`}
               >
                 <item.icon className="h-4 w-4" />
                 {item.label}
               </Link>
             );
          })}
          <Link
            href="/admin"
            className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium shrink-0 ${
              location.startsWith("/admin")
                ? "text-primary bg-primary/10 border border-primary/20"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Admin
          </Link>
        </div>
      </div>

      <main className="flex-1 container mx-auto px-4 md:px-8 py-8">
        {children}
      </main>

      <footer className="border-t border-border/50 py-6 text-center text-xs font-mono text-muted-foreground">
        <div className="container mx-auto">
          <p>DATA_STREAM: ACTIVE | LAST_UPDATE: {new Date().toISOString().split('T')[0]}</p>
        </div>
      </footer>
    </div>
  );
}
