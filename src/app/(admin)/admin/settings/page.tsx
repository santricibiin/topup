import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { DIGIFLAZZ_CONFIG, DUITKU_CONFIG, APP_CONFIG } from "@/constants";

export const metadata: Metadata = { title: "Admin · Pengaturan" };

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pengaturan</h1>
        <p className="text-sm text-muted-foreground">
          Konfigurasi aplikasi dari environment variable.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-3 p-6 text-sm">
          <Row label="App Name" value={APP_CONFIG.name} />
          <Row label="App URL" value={APP_CONFIG.url} />
          <Row label="Digiflazz Mode" value={DIGIFLAZZ_CONFIG.mode} />
          <Row label="Digiflazz Username" value={DIGIFLAZZ_CONFIG.username} />
          <Row
            label="Digiflazz API Key"
            value={mask(DIGIFLAZZ_CONFIG.apiKey)}
          />
          <Row label="Duitku Mode" value={DUITKU_CONFIG.mode} />
          <Row
            label="Duitku Merchant Code"
            value={DUITKU_CONFIG.merchantCode || "-"}
          />
          <Row label="Duitku API Key" value={mask(DUITKU_CONFIG.apiKey)} />
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Untuk mengubah nilai di atas, perbarui file <code>.env</code> dan
        restart aplikasi.
      </p>
    </div>
  );
}

function mask(value: string) {
  if (!value) return "-";
  if (value.length <= 8) return "********";
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/40 pb-2 last:border-0 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate font-medium font-mono text-xs">{value}</span>
    </div>
  );
}
