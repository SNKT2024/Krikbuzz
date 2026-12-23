import type { ExtraType, Scoreboard } from "@/types";

export interface ScoreboardBallInput {
  seq: number;
  runsOffBat: number;
  extras: number;
  extraType: ExtraType | null;
  isWicket: boolean;
}

/**
 * In cricket, wides and no-balls do NOT count as legal deliveries.
 * Byes and leg-byes DO count as legal deliveries.
 */
export function isLegalDelivery(extraType: ExtraType | null): boolean {
  return extraType !== "wide" && extraType !== "no_ball";
}

/**
 * Formats a count of legal deliveries into standard cricket over notation.
 * Example: 0 -> "0.0", 5 -> "0.5", 6 -> "1.0", 14 -> "2.2".
 */
export function formatOvers(legalBalls: number): string {
  const completedOvers = Math.floor(legalBalls / 6);
  const ballsInOver = legalBalls % 6;
  return `${completedOvers}.${ballsInOver}`;
}

/**
 * Computes exact ball-by-ball scoreboard metrics from a list of deliveries.
 * Run rate = (runs / (legalBalls / 6)), rounded to 2 decimal places.
 */
export function computeScoreboard(
  balls: readonly ScoreboardBallInput[],
): Scoreboard {
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let lastSeq = 0;

  for (const ball of balls) {
    runs += ball.runsOffBat + ball.extras;
    if (ball.isWicket) {
      wickets += 1;
    }
    if (isLegalDelivery(ball.extraType)) {
      legalBalls += 1;
    }
    if (ball.seq > lastSeq) {
      lastSeq = ball.seq;
    }
  }

  const runRate =
    legalBalls > 0 ? Number(((runs * 6) / legalBalls).toFixed(2)) : 0;

  return {
    runs,
    wickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate,
    lastSeq,
  };
}
