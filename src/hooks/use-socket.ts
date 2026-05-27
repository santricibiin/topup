"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { io, type Socket } from "socket.io-client";

let socketSingleton: Socket | null = null;

/**
 * useSocket - returns a singleton Socket.IO client connected to /api/socket.
 * Connects only once per page session; disconnects automatically on logout.
 *
 * Server attaches a `userId` room based on `auth.userId` we pass during
 * connection, so any `emitToUser(userId, ...)` from the server reaches us.
 */
export function useSocket(): Socket | null {
  const { data: session, status } = useSession();
  const ref = useRef<Socket | null>(null);

  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.id) {
      // ensure no stale connection
      if (socketSingleton) {
        socketSingleton.disconnect();
        socketSingleton = null;
      }
      return;
    }

    if (!socketSingleton) {
      socketSingleton = io({
        path: "/api/socket",
        auth: { userId: session.user.id },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
      });
    }
    ref.current = socketSingleton;
    return () => {
      // we keep the singleton alive between navigations
    };
  }, [status, session?.user?.id]);

  return ref.current;
}

/**
 * Helper to subscribe a Socket.IO client to events for a specific
 * transaction invoice. Returns a cleanup function.
 */
export function subscribeTransaction(
  socket: Socket,
  invoiceNumber: string,
  handler: (payload: unknown) => void,
): () => void {
  socket.emit("subscribe:transaction", invoiceNumber);
  socket.on("transaction:update", handler);
  return () => {
    socket.emit("unsubscribe:transaction", invoiceNumber);
    socket.off("transaction:update", handler);
  };
}
