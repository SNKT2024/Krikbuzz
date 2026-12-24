import { PrismaClient } from "@prisma/client";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SYNC_INTERVAL_MS = 600;

function isLegalDelivery(extraType) {
  return extraType !== "wide" && extraType !== "no_ball";
}

function formatOvers(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

export function mapBallsWithOvers(allBallsOrdered) {
  let legalBalls = 0;
  return allBallsOrdered.map((ball) => {
    const extraType = ball.extraType ?? null;
    const isLegal = isLegalDelivery(extraType);
    if (isLegal) {
      legalBalls += 1;
    }
    return {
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
      createdAt:
        ball.createdAt instanceof Date
          ? ball.createdAt.toISOString()
          : ball.createdAt,
    };
  });
}

function getPrisma() {
  if (!globalThis.__krikbuzzPrisma) {
    globalThis.__krikbuzzPrisma = new PrismaClient({
      log: ["error"],
    });
  }
  return globalThis.__krikbuzzPrisma;
}

function sendBall(state, ball) {
  if (ball.seq <= state.lastSentSeq) return;
  if (state.ws.readyState !== 1) return; // WebSocket.OPEN

  const message = JSON.stringify({
    type: "ball",
    seq: ball.seq,
    ball,
  });
  state.ws.send(message);
  state.lastSentSeq = ball.seq;
}

export function getOrCreateWsHub() {
  if (globalThis.__krikbuzzWsHub) {
    return globalThis.__krikbuzzWsHub;
  }

  /** @type {Map<string, Set<{ ws: import('ws').WebSocket, lastSentSeq: number, buffering: boolean, pending: Array<any> }>>} */
  const rooms = new Map();
  /** @type {Map<string, number>} */
  const roomMaxSeq = new Map();
  let syncInFlight = false;

  function broadcastBall(matchId, ball) {
    const prevMax = roomMaxSeq.get(matchId) ?? 0;
    if (ball.seq > prevMax) {
      roomMaxSeq.set(matchId, ball.seq);
    }

    const room = rooms.get(matchId);
    if (!room || room.size === 0) return;

    for (const state of room) {
      if (state.buffering) {
        state.pending.push(ball);
      } else {
        sendBall(state, ball);
      }
    }
  }

  async function syncActiveRooms() {
    if (syncInFlight || rooms.size === 0) return;
    syncInFlight = true;
    try {
      const prisma = getPrisma();
      const activeMatchIds = [...rooms.entries()]
        .filter(([, clients]) => clients.size > 0)
        .map(([matchId]) => matchId);

      for (const matchId of activeMatchIds) {
        const knownSeq = roomMaxSeq.get(matchId) ?? 0;
        const newerCount = await prisma.ball.count({
          where: { matchId, seq: { gt: knownSeq } },
        });
        if (newerCount === 0) continue;

        const allBalls = await prisma.ball.findMany({
          where: { matchId },
          orderBy: { seq: "asc" },
        });
        const mapped = mapBallsWithOvers(allBalls);
        for (const ball of mapped) {
          if (ball.seq > knownSeq) {
            broadcastBall(matchId, ball);
          }
        }
      }
    } catch (error) {
      console.error("[ws] Sync error:", error);
    } finally {
      syncInFlight = false;
    }
  }

  const syncTimer = setInterval(() => {
    void syncActiveRooms();
  }, SYNC_INTERVAL_MS);
  if (typeof syncTimer.unref === "function") {
    syncTimer.unref();
  }

  async function attachClient(ws, matchId, since) {
    if (!UUID_RE.test(matchId)) {
      ws.close(1008, "Invalid matchId");
      return;
    }

    const prisma = getPrisma();
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true },
    });
    if (!match) {
      ws.close(1008, "Match not found");
      return;
    }

    const state = {
      ws,
      lastSentSeq: since,
      buffering: true,
      pending: [],
    };

    let room = rooms.get(matchId);
    if (!room) {
      room = new Set();
      rooms.set(matchId, room);
    }
    room.add(state);

    ws.on("close", () => {
      const currentRoom = rooms.get(matchId);
      if (currentRoom) {
        currentRoom.delete(state);
        if (currentRoom.size === 0) {
          rooms.delete(matchId);
        }
      }
    });

    ws.on("error", () => {
      // handled on close
    });

    try {
      // 1. Replay all missed deliveries strictly ordered by seq ASC.
      const allBalls = await prisma.ball.findMany({
        where: { matchId },
        orderBy: { seq: "asc" },
      });
      const mapped = mapBallsWithOvers(allBalls);

      const maxSeq = mapped.length > 0 ? mapped[mapped.length - 1].seq : 0;
      const prevMax = roomMaxSeq.get(matchId) ?? 0;
      if (maxSeq > prevMax) {
        roomMaxSeq.set(matchId, maxSeq);
      }

      for (const ball of mapped) {
        if (ball.seq > since) {
          sendBall(state, ball);
        }
      }

      // 2. Flush any live balls that arrived while catch-up was in flight.
      if (state.pending.length > 0) {
        state.pending.sort((a, b) => a.seq - b.seq);
        for (const ball of state.pending) {
          sendBall(state, ball);
        }
        state.pending = [];
      }

      state.buffering = false;
    } catch (error) {
      console.error("[ws] Catch-up error:", error);
      state.buffering = false;
      ws.close(1011, "Failed to load match history");
    }
  }

  const hub = {
    rooms,
    broadcastBall,
    attachClient,
    close() {
      clearInterval(syncTimer);
    },
  };

  globalThis.__krikbuzzWsHub = hub;
  return hub;
}
