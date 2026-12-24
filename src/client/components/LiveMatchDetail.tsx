"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircleIcon } from "@/client/components/Icons";
import { fetchLiveMatches } from "@/client/lib/api";
import { computeScoreboard } from "@/shared/utils/scoreboard";
import type { BallRecord, MatchSummary } from "@/types";

interface LiveMatchDetailProps {
  matchId: string;
}

interface WsBallMessage {
  type: "ball";
  seq: number;
  ball: BallRecord;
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

function mergeBall(existing: BallRecord[], incoming: BallRecord): BallRecord[] {
  if (existing.some((b) => b.seq === incoming.seq)) {
    return existing;
  }
  return [...existing, incoming].sort((a, b) => a.seq - b.seq);
}

export function LiveMatchDetail({ matchId }: LiveMatchDetailProps) {
  const [match, setMatch] = useState<MatchSummary | null>(null);
  const [balls, setBalls] = useState<BallRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSeqRef = useRef(0);

  useEffect(() => {
    let active = true;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let retryAttempt = 0;

    fetchLiveMatches()
      .then((res) => {
        if (!active) return;
        const found = res.matches.find((m) => m.id === matchId) ?? null;
        setMatch(found);
      })
      .catch(() => {
        // match header stays fallback title if unavailable
      });

    function connect() {
      if (!active) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const url = `${protocol}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeqRef.current}`;

      ws = new WebSocket(url);

      ws.onopen = () => {
        if (!active) return;
        retryAttempt = 0;
        setConnected(true);
        setError(null);
        setLoading(false);
      };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const data = JSON.parse(String(event.data)) as WsBallMessage;
          if (data.type === "ball" && data.ball) {
            if (data.seq > lastSeqRef.current) {
              lastSeqRef.current = data.seq;
            }
            setBalls((prev) => mergeBall(prev, data.ball));
            setLoading(false);
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        if (!active) return;
        setConnected(false);
      };

      ws.onclose = () => {
        if (!active) return;
        setConnected(false);
        setLoading(false);
        const delay = Math.min(3000, 300 * 2 ** retryAttempt);
        retryAttempt += 1;
        reconnectTimer = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      active = false;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
      if (ws) {
        ws.close();
      }
    };
  }, [matchId]);

  const scoreboard = useMemo(() => computeScoreboard(balls), [balls]);
  const newestFirst = useMemo(() => [...balls].reverse(), [balls]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/matches"
          className="button button-secondary text-xs py-2 px-3 whitespace-nowrap"
        >
          &larr; Matches
        </Link>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider ${
            connected
              ? "bg-[var(--flat-green-dark)] text-white"
              : "bg-[var(--flat-border)] text-[var(--flat-text)]"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              connected ? "bg-white" : "bg-[var(--flat-muted)]"
            }`}
            aria-hidden="true"
          />
          {connected ? "Live" : "Reconnecting"}
        </span>
      </div>

      {error && (
        <div className="flat-alert flat-alert-error" role="alert">
          <AlertCircleIcon className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Scoreboard */}
      <section className="card p-4 sm:p-5 space-y-4" aria-label="Scoreboard">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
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

      {/* Commentary */}
      <section className="space-y-2.5" aria-label="Commentary">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--flat-muted)]">
          Commentary
        </h2>

        {loading ? (
          <div className="card p-5 text-center" role="status" aria-live="polite">
            <p className="text-sm text-[var(--flat-muted)]">Loading...</p>
          </div>
        ) : newestFirst.length === 0 ? (
          <div className="card p-5 text-center">
            <p className="text-sm text-[var(--flat-muted)]">
              No deliveries yet.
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

                  <p className="min-w-0 flex-1 text-sm text-[var(--flat-text)] leading-snug pt-0.5">
                    {ball.commentary ?? ""}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
