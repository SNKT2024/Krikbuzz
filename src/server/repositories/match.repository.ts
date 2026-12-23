import type { Ball as PrismaBall, Match as PrismaMatch } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import {
  computeScoreboard,
  formatOvers,
  isLegalDelivery,
} from "@/shared/utils/scoreboard";
import type { BallRecord, ExtraType, MatchSummary } from "@/types";

export interface MatchRepository {
  findLiveMatches(): Promise<MatchSummary[]>;
  findMatchById(id: string): Promise<PrismaMatch | null>;
  findBallsSince(matchId: string, since: number): Promise<BallRecord[]>;
}

function mapMatchToSummary(
  match: PrismaMatch & { balls: PrismaBall[] },
): MatchSummary {
  return {
    id: match.id,
    title: match.title,
    teamA: match.teamA,
    teamB: match.teamB,
    battingTeam: match.battingTeam,
    venue: match.venue,
    format: match.format,
    status: match.status,
    scoreboard: computeScoreboard(
      match.balls.map((b) => ({
        seq: b.seq,
        runsOffBat: b.runsOffBat,
        extras: b.extras,
        extraType: b.extraType as ExtraType | null,
        isWicket: b.isWicket,
      })),
    ),
    createdAt: match.createdAt.toISOString(),
    updatedAt: match.updatedAt.toISOString(),
  };
}

/**
 * Computes exact per-delivery `over` label from cumulative legal balls
 * before returning every delivery with seq > since.
 */
function mapBallsWithOvers(
  allBallsOrdered: PrismaBall[],
  since: number,
): BallRecord[] {
  let legalBalls = 0;
  const result: BallRecord[] = [];

  for (const ball of allBallsOrdered) {
    const extraType = ball.extraType as ExtraType | null;
    const isLegal = isLegalDelivery(extraType);
    if (isLegal) {
      legalBalls += 1;
    }

    if (ball.seq > since) {
      result.push({
        id: ball.id,
        matchId: ball.matchId,
        seq: ball.seq,
        innings: ball.innings,
        runsOffBat: ball.runsOffBat,
        extras: ball.extras,
        extraType,
        totalRuns: ball.runsOffBat + ball.extras,
        isLegal,
        isWicket: ball.isWicket,
        over: formatOvers(legalBalls),
        commentary: ball.commentary,
        createdAt: ball.createdAt.toISOString(),
      });
    }
  }

  return result;
}

export const matchRepository: MatchRepository = {
  async findLiveMatches(): Promise<MatchSummary[]> {
    const matches = await prisma.match.findMany({
      where: { status: "live" },
      include: {
        balls: {
          orderBy: { seq: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return matches.map(mapMatchToSummary);
  },

  async findMatchById(id: string): Promise<PrismaMatch | null> {
    return prisma.match.findUnique({ where: { id } });
  },

  async findBallsSince(matchId: string, since: number): Promise<BallRecord[]> {
    const allBalls = await prisma.match.findUnique({
      where: { id: matchId },
      select: {
        balls: {
          orderBy: { seq: "asc" },
        },
      },
    });
    if (!allBalls) {
      return [];
    }
    return mapBallsWithOvers(allBalls.balls, since);
  },
};
