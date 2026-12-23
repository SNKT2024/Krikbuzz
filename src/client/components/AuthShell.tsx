import Link from "next/link";
import type { ReactNode } from "react";
import { CricketIcon } from "@/client/components/Icons";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  activeRoute: "home" | "login" | "signup";
  children: ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  activeRoute,
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--flat-bg)]">
      {/* Bold 2D color strip */}
      <div className="h-1.5 w-full flex" aria-hidden="true">
        <div className="flex-1 bg-[var(--flat-orange)]" />
        <div className="flex-1 bg-[var(--flat-blue)]" />
        <div className="flex-1 bg-[var(--flat-green)]" />
        <div className="flex-1 bg-[var(--flat-amber)]" />
        <div className="flex-1 bg-[var(--flat-purple)]" />
        <div className="flex-1 bg-[var(--flat-cyan)]" />
      </div>

      {/* Mobile-first compact top navigation */}
      <header className="bg-[var(--flat-surface)] border-b border-[var(--flat-border)]">
        <div className="w-full max-w-md mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 focus-visible:outline-3 focus-visible:outline-[var(--flat-text)] focus-visible:outline-offset-2 rounded-md"
          >
            <div className="icon-tile icon-tile-sm icon-tile-orange">
              <CricketIcon width={18} height={18} />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-[var(--flat-text)]">
              krikbuzz
            </span>
          </Link>

          <nav
            aria-label="Authentication navigation"
            className="flex items-center gap-1.5 sm:gap-2 shrink-0"
          >
            <Link
              href="/login"
              className={`button whitespace-nowrap text-xs sm:text-sm py-2 px-2.5 sm:px-3 ${
                activeRoute === "login" ? "" : "button-secondary"
              }`}
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className={`button whitespace-nowrap text-xs sm:text-sm py-2 px-2.5 sm:px-3 ${
                activeRoute === "signup" ? "button-green" : "button-secondary"
              }`}
            >
              Sign Up
            </Link>
          </nav>
        </div>
      </header>

      {/* Mobile-first single centered column */}
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-6 sm:py-10 flex flex-col justify-start">
        <div className="mb-5 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm sm:text-base text-[var(--flat-muted)]">
              {subtitle}
            </p>
          )}
        </div>

        {children}
      </main>
    </div>
  );
}
