/* eslint-disable @typescript-eslint/no-var-requires */
/**
 * Custom Next.js server with Socket.IO support.
 * Run with: node server.js  (or `npm run dev` which calls this)
 */
const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      handle(req, res, parsedUrl);
    } catch (err) {
      console.error("[HTTP_ERROR]", err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  // Initialize Socket.IO
  const io = new Server(httpServer, {
    path: "/api/socket",
    cors: { origin: "*" },
    transports: ["websocket", "polling"],
  });

  // Each user joins a room based on their userId.
  // Webhook handlers will emit("transaction:update", ...) into that room.
  io.on("connection", (socket) => {
    const userId = socket.handshake.auth?.userId;
    if (typeof userId === "string" && userId.length > 0) {
      socket.join(`user:${userId}`);
    }

    socket.on("subscribe:transaction", (invoiceNumber) => {
      if (typeof invoiceNumber === "string" && invoiceNumber.length > 0) {
        socket.join(`trx:${invoiceNumber}`);
      }
    });

    socket.on("unsubscribe:transaction", (invoiceNumber) => {
      if (typeof invoiceNumber === "string" && invoiceNumber.length > 0) {
        socket.leave(`trx:${invoiceNumber}`);
      }
    });
  });

  // Expose io to the rest of the app via globalThis so API routes can emit.
  globalThis.__io = io;

  httpServer
    .once("error", (err) => {
      console.error("[SERVER_ERROR]", err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
      console.log(`> Socket.IO listening on path /api/socket`);
    });
});
