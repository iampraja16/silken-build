import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  ScriptOnce,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { SmoothScrollProvider } from "@/components/portfolio/SmoothScrollProvider";
import { INTRO_GATE_SCRIPT } from "@/components/portfolio/intro/introGate";

function NotFoundComponent() {
  return (
    <div
      data-surface="dark"
      className="flex min-h-screen items-center justify-center bg-[#06070B] px-4 text-[#F4F5F8]"
    >
      <div className="max-w-md text-center">
        <p className="mono-label text-[var(--signal-cyan)]">ERR // 404</p>
        <h1 className="mt-3 text-7xl font-semibold tracking-tight text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-medium text-foreground">Signal lost — page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The route you requested doesn&apos;t exist or has moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div
      data-surface="dark"
      className="flex min-h-screen items-center justify-center bg-[#06070B] px-4 text-[#F4F5F8]"
    >
      <div className="max-w-md text-center">
        <p className="mono-label text-[var(--signal-amber)]">SYS // FAULT</p>
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-foreground">
          This page didn&apos;t load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can retry rendering or return home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-input bg-transparent px-5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#06070B" },
      { title: "Praja — Industrial AIoT Engineer" },
      {
        name: "description",
        content:
          "Portfolio of Muhamad Praja Dewanata — Industrial AIoT Engineer specializing in Embedded Systems, Edge Computing, NVIDIA DeepStream Computer Vision, CAN Bus Telemetry, and GraphRAG.",
      },
      { name: "author", content: "Muhamad Praja Dewanata" },
      { property: "og:title", content: "Praja — Industrial AIoT Engineer" },
      {
        property: "og:description",
        content:
          "Industrial AIoT, Embedded Systems, Edge Computing, DeepStream Computer Vision, and Agentic GraphRAG engineered by Praja.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "icon",
        type: "image/svg+xml",
        href: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%2306070B'/%3E%3Ccircle cx='32' cy='32' r='19' fill='none' stroke='%2338D9F5' stroke-opacity='0.35' stroke-width='2'/%3E%3Ccircle cx='32' cy='32' r='11' fill='none' stroke='%2338D9F5' stroke-width='2.5' stroke-dasharray='46 14'/%3E%3Ccircle cx='32' cy='32' r='4.5' fill='%2338D9F5'/%3E%3C/svg%3E",
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,400..600;1,9..144,400..600&family=JetBrains+Mono:wght@400;500&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // The intro gate script sets data-intro on <html> before hydration.
    <html lang="en" className="bg-[#06070B]" suppressHydrationWarning>
      <head>
        <ScriptOnce>{INTRO_GATE_SCRIPT}</ScriptOnce>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-[#06070B] text-[#F4F5F8] antialiased selection:bg-cyan-400/30">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <SmoothScrollProvider>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <Toaster position="top-right" closeButton richColors />
      </SmoothScrollProvider>
    </QueryClientProvider>
  );
}
