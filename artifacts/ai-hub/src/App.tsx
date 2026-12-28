import { useEffect, useRef } from "react";
import { Layout } from "./components/layout";
import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ClerkProvider, SignIn, SignUp, useClerk } from "@clerk/react";
import { ThemeProvider } from "next-themes";

import Home from "@/pages/home";
import People from "@/pages/people";
import PersonDetail from "@/pages/person-detail";
import Sources from "@/pages/sources";
import Communities from "@/pages/communities";
import NotFound from "@/pages/not-found";
import Feed from "@/pages/feed";
import AgiTracker from "@/pages/agi-tracker";
import Learn from "@/pages/learn";
import MyHub from "@/pages/my-hub";
import Analytics from "@/pages/analytics";
import Admin from "@/pages/admin";
import SearchPage from "@/pages/search";
import Interviews from "@/pages/interviews";
import MyJourney from "@/pages/my-journey";

const queryClient = new QueryClient();

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const rawClerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const clerkProxyUrl = rawClerkProxyUrl?.endsWith("/__clerk")
  ? rawClerkProxyUrl.replace(/\/__clerk$/, "/api/__clerk")
  : rawClerkProxyUrl;
const shouldUseClerkProxy = Boolean(
  clerkProxyUrl && clerkPubKey && !clerkPubKey.startsWith("pk_test_"),
);
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

function SignInPage() {
  return (
    <div className="flex justify-center items-center min-h-[60vh] py-12">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={`${basePath}/`}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex justify-center items-center min-h-[60vh] py-12">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={`${basePath}/`}
      />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/people" component={People} />
        <Route path="/people/:id" component={PersonDetail} />
        <Route path="/agi" component={AgiTracker} />
        <Route path="/feed" component={Feed} />
        <Route path="/sources" component={Sources} />
        <Route path="/communities" component={Communities} />
        <Route path="/learn" component={Learn} />
        <Route path="/my-hub" component={MyHub} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/admin" component={Admin} />
        <Route path="/search" component={SearchPage} />
        <Route path="/my-journey" component={MyJourney} />
        <Route path="/interviews" component={Interviews} />
        <Route path="/sign-in/*?" component={SignInPage} />
        <Route path="/sign-up/*?" component={SignUpPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey!}
      proxyUrl={shouldUseClerkProxy ? clerkProxyUrl : undefined}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="isagihere-theme">
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
    </ThemeProvider>
  );
}

export default App;
