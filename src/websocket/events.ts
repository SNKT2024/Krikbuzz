import type { WebSocketEventName } from "@/types";

export const WS_EVENTS = {
  CONNECTION_ACK: "connection:ack",
  MATCH_SCORE_UPDATE: "match:score:update",
  MATCH_SUBSCRIBE: "match:subscribe",
  MATCH_UNSUBSCRIBE: "match:unsubscribe",
  ERROR: "error",
} as const satisfies Record<string, WebSocketEventName>;
