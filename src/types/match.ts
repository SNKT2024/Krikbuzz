export type MatchStatus = "scheduled" | "live" | "completed";

export type ExtraType = "wide" | "no_ball" | "bye" | "leg_bye";

export interface BallRecord {
  id: string;
  matchId: string;
  seq: number;
  innings: number;
  runsOffBat: number;
  extras: number;
  extraType: ExtraType | null;
  totalRuns: number;
  isLegal: boolean;
  isWicket: boolean;
  over: string;
  commentary: string | null;
  createdAt: string;
}

export interface Scoreboard {
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  lastSeq: number;
}

export interface MatchSummary {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  battingTeam: string;
  venue: string;
  format: string;
  status: MatchStatus;
  scoreboard: Scoreboard;
  createdAt: string;
  updatedAt: string;
}

export interface LiveMatchesResponse {
  matches: MatchSummary[];
}

export interface MatchBallsResponse {
  balls: BallRecord[];
}
