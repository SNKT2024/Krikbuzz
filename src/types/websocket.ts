export type WebSocketEventMap = {
  "connection:ack": { clientId: string; timestamp: string };
  "match:score:update": {
    matchId: string;
    score: string;
    overs: string;
    timestamp: string;
  };
  "match:subscribe": { matchId: string };
  "match:unsubscribe": { matchId: string };
  error: { message: string };
};

export type WebSocketEventName = keyof WebSocketEventMap;

export interface WebSocketMessage<
  E extends WebSocketEventName = WebSocketEventName,
> {
  event: E;
  payload: WebSocketEventMap[E];
}
