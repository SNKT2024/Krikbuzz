import type { BallRecord } from "@/types";

interface WsHub {
  broadcastBall(matchId: string, ball: BallRecord): void;
}

const globalForWs = globalThis as typeof globalThis & {
  __krikbuzzWsHub?: WsHub;
};

/**
 * Immediately fans out a newly recorded delivery to all fans subscribed
 * to the match on the `/ws` WebSocket server.
 */
export function publishBallUpdate(matchId: string, ball: BallRecord): void {
  globalForWs.__krikbuzzWsHub?.broadcastBall(matchId, ball);
}
