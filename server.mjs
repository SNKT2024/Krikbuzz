import { createServer } from "node:http";
import { parse } from "node:url";
import next from "next";
import { WebSocketServer } from "ws";
import { getOrCreateWsHub } from "./src/websocket/server/hub.mjs";

const isProdFlag = process.argv.includes("--prod");
const dev = !isProdFlag && process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME ?? "0.0.0.0";
const port = Number(process.env.PORT ?? 3000);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();

const hub = getOrCreateWsHub();
const wss = new WebSocketServer({ noServer: true });

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30_000);
if (typeof heartbeat.unref === "function") {
  heartbeat.unref();
}

const server = createServer((req, res) => {
  const parsedUrl = parse(req.url ?? "/", true);
  void handle(req, res, parsedUrl);
});

server.on("upgrade", (req, socket, head) => {
  const reqUrl = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  if (reqUrl.pathname !== "/ws") {
    if (dev) return;
    socket.destroy();
    return;
  }

  const matchId = reqUrl.searchParams.get("matchId")?.trim() ?? "";
  const rawSince = reqUrl.searchParams.get("since")?.trim() ?? "0";

  if (!matchId || !/^\d+$/.test(rawSince)) {
    socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");
    socket.destroy();
    return;
  }

  const since = Number(rawSince);

  wss.handleUpgrade(req, socket, head, (ws) => {
    ws.isAlive = true;
    ws.on("pong", () => {
      ws.isAlive = true;
    });
    wss.emit("connection", ws, req);
    void hub.attachClient(ws, matchId, since);
  });
});

server.listen(port, hostname, () => {
  console.log(`> Ready on http://localhost:${port} (WebSocket at /ws)`);
});
