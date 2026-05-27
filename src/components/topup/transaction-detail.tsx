"use client";

import { useEffect, useState, useRef } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatDate, formatIDR } from "@/lib/utils";
import { useSocket, subscribeTransaction } from "@/hooks/use-socket";

type Status =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "REFUNDED"
  | "EXPIRED"
  | "CANCELLED"
  | string;

interface TrxData {
  invoiceNumber: string;
  productName: string;
  productSku: string;
  destination: string;
  amount: number;
  status: Status;
  statusMessage: string | null;
  paymentMethod: "BALANCE" | "DUITKU" | string;
  duitkuPaymentUrl: string | null;
  duitkuPaymentMethod: string | null;
  sn: string | null;
  createdAt: string;
  paidAt: string | null;
  processedAt: string | null;
  completedAt: string | null;
  failedAt: string | null;
  expiredAt: string | null;
}

interface Props {
  initial: TrxData;
}

const FINAL_STATES: Status[] = [
  "SUCCESS",
  "FAILED",
  "REFUNDED",
  "EXPIRED",
  "CANCELLED",
];

export function TransactionDetail({ initial }: Props) {
  const [trx, setTrx] = useState<TrxData>(initial);
  const [polling, setPolling] = useState(!FINAL_STATES.includes(initial.status));
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const socket = useSocket();

  // 1. Realtime subscription via Socket.IO (preferred)
  useEffect(() => {
    if (!socket) return;
    const cleanup = subscribeTransaction(
      socket,
      trx.invoiceNumber,
      (payload) => {
        const data = payload as Partial<TrxData>;
        if (!data || !data.status) return;
        setTrx((prev) => ({ ...prev, ...data }));
        if (FINAL_STATES.includes(data.status as Status)) {
          setPolling(false);
        }
      },
    );
    return cleanup;
  }, [socket, trx.invoiceNumber]);

  // 2. Fallback polling (only when not yet final and Socket.IO is offline)
  useEffect(() => {
    if (!polling) return;
    // If socket already connected, polling cadence can be slower
    const interval = socket?.connected ? 15_000 : 5_000;
    const tick = async () => {
      try {
        const res = await fetch(
          `/api/topup/check-status?invoice=${encodeURIComponent(trx.invoiceNumber)}`,
        );
        const data = (await res.json()) as {
          ok: boolean;
          data?: Partial<TrxData>;
        };
        if (data.ok && data.data) {
          setTrx((prev) => ({ ...prev, ...data.data }));
          if (FINAL_STATES.includes(data.data.status as Status)) {
            setPolling(false);
          }
        }
      } catch {
        /* ignore network blips */
      }
    };
    intervalRef.current = setInterval(tick, interval);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [polling, trx.invoiceNumber, socket?.connected]);

  const copyInvoice = async () => {
    await navigator.clipboard.writeText(trx.invoiceNumber);
    toast.success("Invoice disalin");
  };

  const statusUI = renderStatus(trx.status);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card>
        <CardContent className="space-y-6 p-6">
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Status
              </p>
              <div className="mt-1 flex items-center gap-2">
                {statusUI.icon}
                <span className="text-lg font-semibold">{statusUI.label}</span>
                {polling && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                )}
              </div>
              {trx.statusMessage && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {trx.statusMessage}
                </p>
              )}
            </div>
            {trx.status === "PENDING" && trx.duitkuPaymentUrl && (
              <Button asChild>
                <a href={trx.duitkuPaymentUrl} target="_blank" rel="noreferrer">
                  Lanjutkan pembayaran
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
          </div>

          <Separator />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Invoice">
              <button
                onClick={copyInvoice}
                className="inline-flex items-center gap-2 font-mono text-sm hover:text-primary"
              >
                {trx.invoiceNumber}
                <Copy className="h-3 w-3" />
              </button>
            </Field>
            <Field label="Produk" value={trx.productName} />
            <Field label="SKU" value={trx.productSku} />
            <Field label="Tujuan" value={trx.destination} />
            <Field
              label="Metode"
              value={
                trx.paymentMethod === "BALANCE"
                  ? "Saldo BTopup"
                  : `Duitku${trx.duitkuPaymentMethod ? ` · ${trx.duitkuPaymentMethod}` : ""}`
              }
            />
            <Field label="Total bayar" value={formatIDR(trx.amount)} />
            {trx.sn && <Field label="Serial / Token" value={trx.sn} />}
          </div>
        </CardContent>
      </Card>

      <Card className="h-fit">
        <CardContent className="space-y-4 p-6">
          <p className="text-sm font-semibold tracking-tight">Linimasa</p>
          <ol className="space-y-3 text-sm">
            <Timeline ts={trx.createdAt} label="Dibuat" />
            <Timeline ts={trx.paidAt} label="Dibayar" />
            <Timeline ts={trx.processedAt} label="Diproses" />
            <Timeline
              ts={trx.completedAt}
              label="Selesai"
              accent="text-success"
            />
            <Timeline
              ts={trx.failedAt}
              label="Gagal / Refund"
              accent="text-destructive"
            />
            {trx.expiredAt && trx.status === "EXPIRED" && (
              <Timeline ts={trx.expiredAt} label="Kedaluwarsa" />
            )}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-medium">{children ?? value ?? "-"}</p>
    </div>
  );
}

function Timeline({
  ts,
  label,
  accent,
}: {
  ts: string | null;
  label: string;
  accent?: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <div
        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${ts ? "bg-primary" : "bg-border"}`}
      />
      <div>
        <p className={`font-medium ${accent ?? ""}`}>{label}</p>
        <p className="text-xs text-muted-foreground">
          {ts ? formatDate(ts) : "Belum"}
        </p>
      </div>
    </li>
  );
}

function renderStatus(status: Status) {
  switch (status) {
    case "SUCCESS":
      return {
        icon: <CheckCircle2 className="h-5 w-5 text-success" />,
        label: "Berhasil",
      };
    case "FAILED":
    case "EXPIRED":
    case "CANCELLED":
      return {
        icon: <XCircle className="h-5 w-5 text-destructive" />,
        label:
          status === "FAILED"
            ? "Gagal"
            : status === "EXPIRED"
              ? "Kedaluwarsa"
              : "Dibatalkan",
      };
    case "REFUNDED":
      return {
        icon: <Badge variant="warning">Refund</Badge>,
        label: "Refund",
      };
    case "PAID":
      return {
        icon: <Clock className="h-5 w-5 text-primary" />,
        label: "Sudah Dibayar",
      };
    case "PROCESSING":
      return {
        icon: <Clock className="h-5 w-5 text-primary" />,
        label: "Diproses",
      };
    default:
      return {
        icon: <Clock className="h-5 w-5 text-muted-foreground" />,
        label: "Menunggu Pembayaran",
      };
  }
}
