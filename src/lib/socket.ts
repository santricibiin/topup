import type { Server as IOServer } from "socket.io";

/**
 * Helper to emit Socket.IO events from anywhere in the server-side code.
 * The Socket.IO server instance is attached to `globalThis.__io` by
 * `server.js` (custom Next.js server).
 *
 * If `globalThis.__io` is not available (e.g. during build-time, edge
 * runtime, or in environments where the custom server isn't running),
 * the emit is silently skipped.
 */

declare global {
  // eslint-disable-next-line no-var
  var __io: IOServer | undefined;
}

export interface TransactionUpdatePayload {
  invoiceNumber: string;
  status: string;
  statusMessage?: string | null;
  sn?: string | null;
  amount?: number;
  productName?: string;
  destination?: string;
  paidAt?: string | null;
  completedAt?: string | null;
  failedAt?: string | null;
}

export function emitToUser(
  userId: string,
  event: string,
  payload: unknown,
): void {
  try {
    globalThis.__io?.to(`user:${userId}`).emit(event, payload);
  } catch (err) {
    console.error("[SOCKET_EMIT_USER]", err);
  }
}

export function emitToTransaction(
  invoiceNumber: string,
  event: string,
  payload: unknown,
): void {
  try {
    globalThis.__io?.to(`trx:${invoiceNumber}`).emit(event, payload);
  } catch (err) {
    console.error("[SOCKET_EMIT_TRX]", err);
  }
}

export function emitTransactionUpdate(
  userId: string,
  payload: TransactionUpdatePayload,
): void {
  emitToUser(userId, "transaction:update", payload);
  emitToTransaction(payload.invoiceNumber, "transaction:update", payload);
}

/**
 * Notify the user that their balance changed. Useful for refunds.
 */
export function emitBalanceUpdate(userId: string, newAmount: number): void {
  emitToUser(userId, "balance:update", { amount: newAmount });
}
