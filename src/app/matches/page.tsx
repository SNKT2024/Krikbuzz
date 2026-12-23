import { AppHeader } from "@/client/components/AppHeader";
import { LiveMatchesList } from "@/client/components/LiveMatchesList";

export default function MatchesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--flat-bg)]">
      <AppHeader activeRoute="matches" />

      <main className="flex-1 w-full max-w-md mx-auto px-4 py-6 sm:py-8">
        <div className="mb-5">
          <h1 className="text-2xl font-bold tracking-tight">Live Matches</h1>
        </div>
        <LiveMatchesList />
      </main>
    </div>
  );
}
