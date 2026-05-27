"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronRight,
  Loader2,
  Wallet,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatIDR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

type Product = {
  id: string;
  sku: string;
  name: string;
  brand: string;
  type: string;
  sellPrice: number;
  basePrice: number;
  status: "ACTIVE" | "INACTIVE" | "MAINTENANCE";
  description?: string | null;
};

interface TopupFlowProps {
  category: {
    label: string;
    description: string;
    placeholder: string;
    inputLabel: string;
    needsServerId?: boolean;
  };
  products: Product[];
  userBalance: number;
}

const PAYMENT_OPTIONS = [
  {
    group: "Saldo",
    items: [
      {
        code: "BALANCE",
        method: "BALANCE",
        name: "Saldo BTopup",
        desc: "Bayar instan dari saldo akun.",
        icon: Wallet,
      },
    ],
  },
  {
    group: "Virtual Account",
    items: [
      { code: "BC", method: "DUITKU", name: "BCA Virtual Account", desc: "" },
      { code: "M2", method: "DUITKU", name: "Mandiri Virtual Account", desc: "" },
      { code: "VA", method: "DUITKU", name: "Maybank Virtual Account", desc: "" },
      { code: "B1", method: "DUITKU", name: "CIMB Niaga Virtual Account", desc: "" },
      { code: "BR", method: "DUITKU", name: "BRI Virtual Account", desc: "" },
    ],
  },
  {
    group: "QRIS / E-Wallet",
    items: [
      { code: "SP", method: "DUITKU", name: "QRIS / ShopeePay", desc: "" },
      { code: "OV", method: "DUITKU", name: "OVO", desc: "" },
      { code: "DA", method: "DUITKU", name: "DANA", desc: "" },
      { code: "OL", method: "DUITKU", name: "LinkAja", desc: "" },
    ],
  },
];

export function TopupFlow({ category, products, userBalance }: TopupFlowProps) {
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const [serverId, setServerId] = useState("");
  const [productId, setProductId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<{
    method: "BALANCE" | "DUITKU";
    channel?: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productId) ?? null,
    [productId, products],
  );

  const stepReady = {
    1: destination.trim().length >= 3,
    2: !!productId,
    3: !!paymentMethod,
  };

  // group products by brand for nicer rendering
  const productsByBrand = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of products) {
      const arr = map.get(p.brand) ?? [];
      arr.push(p);
      map.set(p.brand, arr);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [products]);

  // Reset payment if product changes
  useEffect(() => {
    setPaymentMethod(null);
  }, [productId]);

  async function handleSubmit() {
    if (!stepReady[1] || !stepReady[2] || !stepReady[3] || !selectedProduct) {
      toast.error("Lengkapi semua langkah terlebih dahulu");
      return;
    }
    if (
      paymentMethod?.method === "BALANCE" &&
      Number(userBalance) < Number(selectedProduct.sellPrice)
    ) {
      toast.error("Saldo tidak mencukupi. Silakan pilih metode lain.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/topup/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          destination: destination.trim(),
          serverId: serverId.trim() || undefined,
          paymentMethod: paymentMethod!.method,
          duitkuChannel: paymentMethod!.channel,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        invoiceNumber?: string;
        paymentUrl?: string;
      };

      if (!res.ok || !data.ok) {
        toast.error(data.message ?? "Gagal membuat transaksi");
        return;
      }

      if (data.paymentUrl) {
        toast.success("Mengarahkan ke halaman pembayaran...");
        window.location.href = data.paymentUrl;
        return;
      }

      toast.success("Transaksi berhasil dibuat");
      router.push(`/transactions/${data.invoiceNumber}`);
    } catch {
      toast.error("Terjadi kesalahan. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {/* STEP 1 */}
        <StepCard
          step={1}
          title="Masukkan data tujuan"
          done={stepReady[1]}
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="destination">{category.inputLabel}</Label>
              <Input
                id="destination"
                placeholder={category.placeholder}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
              />
            </div>
            {category.needsServerId && (
              <div className="space-y-2">
                <Label htmlFor="serverId">Server ID / Zone ID</Label>
                <Input
                  id="serverId"
                  placeholder="contoh: 2001"
                  value={serverId}
                  onChange={(e) => setServerId(e.target.value)}
                />
              </div>
            )}
          </div>
        </StepCard>

        {/* STEP 2 */}
        <StepCard
          step={2}
          title="Pilih nominal"
          done={stepReady[2]}
          disabled={!stepReady[1]}
        >
          {products.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">
              Belum ada produk yang aktif untuk kategori ini.
            </p>
          ) : (
            <div className="space-y-6">
              {productsByBrand.map(([brand, items]) => (
                <div key={brand}>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {brand}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {items.map((p) => {
                      const active = p.id === productId;
                      const inactive = p.status !== "ACTIVE";
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={inactive}
                          onClick={() => setProductId(p.id)}
                          className={cn(
                            "group relative rounded-xl border p-3 text-left transition-all",
                            active
                              ? "border-primary bg-primary/5"
                              : "border-border bg-background hover:border-primary/40",
                            inactive && "cursor-not-allowed opacity-60",
                          )}
                        >
                          {active && (
                            <CheckCircle2 className="absolute right-2 top-2 h-4 w-4 text-primary" />
                          )}
                          <div className="text-sm font-medium leading-tight">
                            {p.name}
                          </div>
                          <div className="mt-2 flex items-end justify-between gap-2">
                            <Badge variant="outline">
                              {formatIDR(p.sellPrice)}
                            </Badge>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </StepCard>

        {/* STEP 3 */}
        <StepCard
          step={3}
          title="Pilih metode pembayaran"
          done={stepReady[3]}
          disabled={!stepReady[2]}
        >
          <Accordion
            type="single"
            collapsible
            defaultValue="Saldo"
            className="w-full"
          >
            {PAYMENT_OPTIONS.map((group) => (
              <AccordionItem key={group.group} value={group.group}>
                <AccordionTrigger>{group.group}</AccordionTrigger>
                <AccordionContent>
                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {group.items.map((opt) => {
                      const active =
                        paymentMethod?.method === opt.method &&
                        paymentMethod?.channel === (opt.code === "BALANCE" ? undefined : opt.code);
                      const isBalance = opt.method === "BALANCE";
                      const balanceTooLow =
                        isBalance &&
                        selectedProduct &&
                        userBalance < Number(selectedProduct.sellPrice);
                      return (
                        <li key={opt.code}>
                          <button
                            type="button"
                            disabled={!!balanceTooLow}
                            onClick={() =>
                              setPaymentMethod({
                                method: opt.method as "BALANCE" | "DUITKU",
                                channel:
                                  opt.method === "BALANCE"
                                    ? undefined
                                    : opt.code,
                              })
                            }
                            className={cn(
                              "flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-colors",
                              active
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/40",
                              balanceTooLow && "cursor-not-allowed opacity-60",
                            )}
                          >
                            <div className="flex items-center gap-3">
                              {isBalance ? (
                                <Wallet className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <CreditCard className="h-4 w-4 text-muted-foreground" />
                              )}
                              <div>
                                <div className="font-medium">{opt.name}</div>
                                {isBalance ? (
                                  <div className="text-xs text-muted-foreground">
                                    {formatIDR(userBalance)}
                                    {balanceTooLow ? " · saldo kurang" : ""}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                            <ChevronRight
                              className={cn(
                                "h-4 w-4 text-muted-foreground transition-transform",
                                active && "rotate-90 text-primary",
                              )}
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </StepCard>
      </div>

      {/* SUMMARY (sticky) */}
      <Card className="h-fit lg:sticky lg:top-20">
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold tracking-tight">
              Ringkasan
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <Row label="Kategori" value={category.label} />
            <Row
              label={category.inputLabel}
              value={destination || "-"}
            />
            {category.needsServerId && (
              <Row label="Server ID" value={serverId || "-"} />
            )}
            <Row
              label="Produk"
              value={selectedProduct?.name ?? "-"}
            />
            <Row
              label="Pembayaran"
              value={
                paymentMethod
                  ? paymentMethod.method === "BALANCE"
                    ? "Saldo BTopup"
                    : `Duitku · ${paymentMethod.channel}`
                  : "-"
              }
            />
          </div>
          <div className="flex items-center justify-between border-t border-border/60 pt-4">
            <span className="text-sm text-muted-foreground">Total bayar</span>
            <span className="text-base font-semibold">
              {selectedProduct ? formatIDR(selectedProduct.sellPrice) : "-"}
            </span>
          </div>
          <Button
            size="lg"
            className="w-full"
            disabled={
              submitting ||
              !stepReady[1] ||
              !stepReady[2] ||
              !stepReady[3]
            }
            onClick={handleSubmit}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Memproses...
              </>
            ) : (
              "Bayar sekarang"
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Dengan melanjutkan, kamu menyetujui syarat & ketentuan kami.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function StepCard({
  step,
  title,
  done,
  disabled,
  children,
}: {
  step: number;
  title: string;
  done?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn(disabled && "opacity-60 pointer-events-none")}>
      <CardContent className="p-6">
        <div className="mb-4 flex items-center gap-3">
          <div
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
              done
                ? "bg-success text-success-foreground"
                : "bg-secondary text-foreground",
            )}
          >
            {done ? <CheckCircle2 className="h-4 w-4" /> : step}
          </div>
          <h3 className="text-base font-semibold tracking-tight">{title}</h3>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[60%] truncate text-right font-medium">
        {value}
      </span>
    </div>
  );
}
