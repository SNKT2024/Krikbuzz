"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  RefreshIcon,
} from "@/client/components/Icons";
import { fetchLiveMatches } from "@/client/lib/api";
import type { MatchSummary } from "@/types";

export function LiveMatchesList() {
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMatches = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    }
    try {
      const data = await fetchLiveMatches();
      setMatches(data.matches);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load live matches.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchLiveMatches()
      .then((data) => {
        if (!active) return;
        setMatches(data.matches);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load live matches.",
        );
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    const interval = setInterval(() => {
      if (!active) return;
      void fetchLiveMatches()
        .then((data) => {
          if (active) setMatches(data.matches);
        })
        .catch(() => {
          // keep last known scores during transient errors
        });
    }, 10_000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider bg-[var(--flat-orange-dark)] text-white">
          <span
            className="w-2 h-2 rounded-full bg-white"
            aria-hidden="true"
          />
          Live Now ({matches.length})
        </span>

        <button
          type="button"
          onClick={() => void loadMatches(true)}
          disabled={refreshing}
          aria-label="Refresh live matches"
          className="button button-secondary text-xs py-2 px-3 whitespace-nowrap"
        >
          <RefreshIcon width={14} height={14} />
          <span>{refreshing ? "Updating..." : "Refresh"}</span>
        </button>
      </div>

      {loading && (
        <div className="card p-6 text-center" role="status" aria-live="polite">
          <p className="text-sm font-medium text-[var(--flat-muted)]">
            Loading live matches...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="flat-alert flat-alert-error" role="alert">
          <AlertCircleIcon className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && matches.length === 0 && (
        <div className="card p-6 text-center">
          <p className="text-sm font-medium text-[var(--flat-muted)]">
            No live matches right now.
          </p>
        </div>
      )}

      {!loading && matches.length > 0 && (
        <ul className="space-y-3" aria-label="Live matches">
          {matches.map((match) => (
            <li key={match.id}>
              <Link
                href={`/matches/${match.id}`}
                className="card block p-4 hover:border-[var(--flat-blue-dark)] focus-visible:outline-3 focus-visible:outline-[var(--flat-text)] focus-visible:outline-offset-2 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold leading-snug truncate">
                      {match.title}
                    </h2>
                    <p className="text-xs text-[var(--flat-muted)] truncate mt-0.5">
                      {match.venue}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded text-xs font-bold bg-[var(--flat-amber)] text-[var(--flat-text)]">
                    {match.format}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 p-3 rounded-md bg-[var(--flat-bg)] border border-[var(--flat-border)]">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--flat-muted)]">
                      {match.battingTeam}
                    </div>
                    <div className="text-2xl font-bold leading-tight text-[var(--flat-text)] tabular-nums">
                      {match.scoreboard.runs}/{match.scoreboard.wickets}
                      <span className="ml-2 text-sm font-medium text-[var(--flat-muted)]">
                        ({match.scoreboard.overs} ov)
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--flat-muted)]">
                      RR
                    </div>
                    <div className="text-lg font-bold text-[var(--flat-blue-dark)] tabular-nums">
                      {match.scoreboard.runRate.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs font-bold text-[var(--flat-blue-dark)]">
                  <span>View ball-by-ball</span>
                  <ArrowRightIcon width={14} height={14} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
