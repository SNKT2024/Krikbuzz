import { Suspense } from "react";
import { AppHeader } from "@/client/components/AppHeader";
import { LiveMatchDetail } from "@/client/components/LiveMatchDetail";

async function MatchDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LiveMatchDetail matchId={id} />;
}

export default function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--flat-bg)]">
      <AppHeader activeRoute="matches" />

      <main className="flex-1 w-full max-w-md mx-auto px-4 py-6 sm:py-8">
        <Suspense
          fallback={
            <div className="card p-6 text-center text-sm text-[var(--flat-muted)]">
              Loading scoreboard...
            </div>
          }
        >
          <MatchDetailLoader params={params} />
        </Suspense>
      </main>
    </div>
  );
}
