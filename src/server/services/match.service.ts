import { matchRepository } from "@/server/repositories/match.repository";
import type { BallRecord, MatchSummary } from "@/types";

export class MatchError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "MatchError";
  }
}

export async function getLiveMatches(): Promise<MatchSummary[]> {
  return matchRepository.findLiveMatches();
}

export async function getMatchBallsSince(
  matchId: string,
  since: number,
): Promise<BallRecord[]> {
  const match = await matchRepository.findMatchById(matchId);
  if (!match) {
    throw new MatchError("Match not found", 404, "MATCH_NOT_FOUND");
  }
  return matchRepository.findBallsSince(matchId, since);
}
