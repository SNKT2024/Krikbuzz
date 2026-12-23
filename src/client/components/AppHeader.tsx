import Link from "next/link";
import { CricketIcon } from "@/client/components/Icons";

interface AppHeaderProps {
  activeRoute: "home" | "matches" | "login" | "signup";
}

export function AppHeader({ activeRoute }: AppHeaderProps) {
  return (
    <>
      <div className="h-1.5 w-full flex" aria-hidden="true">
        <div className="flex-1 bg-[var(--flat-orange)]" />
        <div className="flex-1 bg-[var(--flat-blue)]" />
        <div className="flex-1 bg-[var(--flat-green)]" />
        <div className="flex-1 bg-[var(--flat-amber)]" />
        <div className="flex-1 bg-[var(--flat-purple)]" />
        <div className="flex-1 bg-[var(--flat-cyan)]" />
      </div>

      <header className="bg-[var(--flat-surface)] border-b border-[var(--flat-border)]">
        <div className="w-full max-w-md mx-auto px-4 h-14 flex items-center justify-between gap-2">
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
            aria-label="Primary navigation"
            className="flex items-center gap-1.5 shrink-0"
          >
            <Link
              href="/matches"
              className={`button whitespace-nowrap text-xs py-2 px-2.5 ${
                activeRoute === "matches" ? "button-orange" : "button-secondary"
              }`}
            >
              Live
            </Link>
            <Link
              href="/login"
              className={`button whitespace-nowrap text-xs py-2 px-2.5 ${
                activeRoute === "login" ? "" : "button-secondary"
              }`}
            >
              Sign In
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}
