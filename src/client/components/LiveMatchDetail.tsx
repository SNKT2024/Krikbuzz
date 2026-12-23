"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircleIcon,
  RefreshIcon,
} from "@/client/components/Icons";
import { fetchLiveMatches, fetchMatchBallsSince } from "@/client/lib/api";
import { computeScoreboard } from "@/shared/utils/scoreboard";
import type { BallRecord, MatchSummary } from "@/types";

interface LiveMatchDetailProps {
  matchId: string;
}

function getBallBadge(ball: BallRecord): { label: string; className: string } {
  if (ball.isWicket) {
    return {
      label: "W",
      className: "bg-[var(--flat-orange-dark)] text-white",
    };
  }
  if (ball.extraType === "wide") {
    return {
      label: `${ball.totalRuns}WD`,
      className: "bg-[var(--flat-amber)] text-[var(--flat-text)]",
    };
  }
  if (ball.extraType === "no_ball") {
    return {
      label: `${ball.totalRuns}NB`,
      className: "bg-[var(--flat-amber)] text-[var(--flat-text)]",
    };
  }
  if (ball.extraType === "bye") {
    return {
      label: `${ball.totalRuns}B`,
      className: "bg-[var(--flat-amber)] text-[var(--flat-text)]",
    };
  }
  if (ball.extraType === "leg_bye") {
    return {
      label: `${ball.totalRuns}LB`,
      className: "bg-[var(--flat-amber)] text-[var(--flat-text)]",
    };
  }
  if (ball.runsOffBat === 6) {
    return {
      label: "6",
      className: "bg-[var(--flat-purple)] text-white",
    };
  }
  if (ball.runsOffBat === 4) {
    return {
      label: "4",
      className: "bg-[var(--flat-green-dark)] text-white",
    };
  }
  return {
    label: String(ball.totalRuns),
    className:
      ball.totalRuns === 0
        ? "bg-[var(--flat-border)] text-[var(--flat-text)]"
        : "bg-[var(--flat-blue-dark)] text-white",
  };
}

function mergeBalls(
  existing: BallRecord[],
  incoming: BallRecord[],
): BallRecord[] {
  if (incoming.length === 0) return existing;
  const seen = new Set(existing.map((b) => b.seq));
  const next = [...existing];
  for (const ball of incoming) {
    if (!seen.has(ball.seq)) {
      seen.add(ball.seq);
      next.push(ball);
    }
  }
  return next.sort((a, b) => a.seq - b.seq);
}

export function LiveMatchDetail({ matchId }: LiveMatchDetailProps) {
  const [match, setMatch] = useState<MatchSummary | null>(null);
  const [balls, setBalls] = useState<BallRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSeqRef = useRef(0);

  const pollNewBalls = useCallback(async () => {
    setPolling(true);
    try {
      const data = await fetchMatchBallsSince(matchId, lastSeqRef.current);
      if (data.balls.length > 0) {
        setBalls((prev) => {
          const merged = mergeBalls(prev, data.balls);
          lastSeqRef.current = merged[merged.length - 1]?.seq ?? 0;
          return merged;
        });
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh deliveries.",
      );
    } finally {
      setPolling(false);
    }
  }, [matchId]);

  useEffect(() => {
    let active = true;

    Promise.all([
      fetchLiveMatches(),
      fetchMatchBallsSince(matchId, 0),
    ])
      .then(([matchesRes, ballsRes]) => {
        if (!active) return;
        const found = matchesRes.matches.find((m) => m.id === matchId) ?? null;
        setMatch(found);
        const ordered = mergeBalls([], ballsRes.balls);
        setBalls(ordered);
        lastSeqRef.current = ordered[ordered.length - 1]?.seq ?? 0;
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load match feed.",
        );
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    const interval = setInterval(() => {
      if (!active) return;
      void fetchMatchBallsSince(matchId, lastSeqRef.current)
        .then((data) => {
          if (!active || data.balls.length === 0) return;
          setBalls((prev) => {
            const merged = mergeBalls(prev, data.balls);
            lastSeqRef.current = merged[merged.length - 1]?.seq ?? 0;
            return merged;
          });
        })
        .catch(() => {
          // keep last known feed during transient errors
        });
    }, 5_000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [matchId]);

  const scoreboard = useMemo(() => computeScoreboard(balls), [balls]);
  const newestFirst = useMemo(() => [...balls].reverse(), [balls]);

  if (loading) {
    return (
      <div className="card p-6 text-center" role="status" aria-live="polite">
        <p className="text-sm font-medium text-[var(--flat-muted)]">
          Loading scoreboard...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/matches"
          className="button button-secondary text-xs py-2 px-3 whitespace-nowrap"
        >
          &larr; Live Matches
        </Link>

        <button
          type="button"
          onClick={() => void pollNewBalls()}
          disabled={polling}
          aria-label="Fetch new deliveries"
          className="button text-xs py-2 px-3 whitespace-nowrap"
        >
          <RefreshIcon width={14} height={14} />
          <span>{polling ? "Syncing..." : "Refresh"}</span>
        </button>
      </div>

      {error && (
        <div className="flat-alert flat-alert-error" role="alert">
          <AlertCircleIcon className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Scoreboard Card */}
      <section className="card p-4 sm:p-5 space-y-4" aria-label="Scoreboard">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-[var(--flat-orange-dark)] text-white mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white" aria-hidden="true" />
              Live
            </span>
            <h1 className="text-lg sm:text-xl font-bold leading-snug">
              {match ? match.title : "Live Match"}
            </h1>
            {match && (
              <p className="text-xs text-[var(--flat-muted)] mt-0.5">
                {match.venue}
              </p>
            )}
          </div>
          {match && (
            <span className="shrink-0 px-2 py-0.5 rounded text-xs font-bold bg-[var(--flat-amber)] text-[var(--flat-text)]">
              {match.format}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-md bg-[var(--flat-bg)] border border-[var(--flat-border)] text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--flat-muted)]">
              Score
            </div>
            <div className="text-xl sm:text-2xl font-bold text-[var(--flat-text)] tabular-nums mt-0.5">
              {scoreboard.runs}/{scoreboard.wickets}
            </div>
          </div>

          <div className="p-3 rounded-md bg-[var(--flat-bg)] border border-[var(--flat-border)] text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--flat-muted)]">
              Overs
            </div>
            <div className="text-xl sm:text-2xl font-bold text-[var(--flat-text)] tabular-nums mt-0.5">
              {scoreboard.overs}
            </div>
          </div>

          <div className="p-3 rounded-md bg-[var(--flat-bg)] border border-[var(--flat-border)] text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--flat-muted)]">
              Run Rate
            </div>
            <div className="text-xl sm:text-2xl font-bold text-[var(--flat-blue-dark)] tabular-nums mt-0.5">
              {scoreboard.runRate.toFixed(2)}
            </div>
          </div>
        </div>
      </section>

      {/* Ball-by-ball Feed */}
      <section className="space-y-2.5" aria-label="Ball by ball commentary">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--flat-muted)]">
            Ball-by-Ball
          </h2>
          <span className="text-xs font-mono text-[var(--flat-muted)]">
            seq #{scoreboard.lastSeq}
          </span>
        </div>

        {newestFirst.length === 0 ? (
          <div className="card p-5 text-center">
            <p className="text-sm text-[var(--flat-muted)]">
              No deliveries bowled yet.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {newestFirst.map((ball) => {
              const badge = getBallBadge(ball);
              return (
                <li
                  key={ball.id}
                  className="card p-3.5 flex items-start gap-3"
                >
                  <div className="flex flex-col items-center shrink-0 w-12">
                    <span
                      className={`w-10 h-10 rounded-md grid place-items-center text-xs font-bold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <span className="mt-1 text-[11px] font-mono text-[var(--flat-muted)] tabular-nums">
                      {ball.over}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-[var(--flat-text)] leading-snug">
                      {ball.commentary ?? "Delivery recorded."}
                    </p>
                    <p className="mt-1 text-[11px] font-mono text-[var(--flat-muted)]">
                      #{ball.seq}
                      {!ball.isLegal ? " · Extra ball" : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
