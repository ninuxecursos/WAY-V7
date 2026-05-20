import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import QRCode from "qrcode";
import { CheckCircle2, Download, QrCode as QrIcon, Loader2, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getMyOrderCheckin } from "@/lib/checkin.functions";

type Props = { orderId: string };

export function OrderCheckinQR({ orderId }: Props) {
  const getCheckin = useServerFn(getMyOrderCheckin);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<{
    token: string;
    code: string | null;
    expiresAt: string | null;
    ttlMs: number;
    status: string;
    checkedInAt: string | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const refresh = useRef(async () => {});
  useEffect(() => {
    let cancelled = false;
    refresh.current = async () => {
      try {
        const r = await getCheckin({ data: { orderId } });
        if (cancelled) return;
        setData({
          token: r.token,
          code: r.code ?? null,
          expiresAt: r.expiresAt ?? null,
          ttlMs: r.ttlMs ?? 60_000,
          status: r.status,
          checkedInAt: r.checkedInAt,
        });
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Erro ao carregar QR.");
      }
    };
    refresh.current();
    return () => {
      cancelled = true;
    };
  }, [orderId, getCheckin]);

  // Auto-rotação: ressolicita o código pouco antes de expirar.
  useEffect(() => {
    if (!data?.expiresAt) return;
    const expMs = new Date(data.expiresAt).getTime();
    const refreshIn = Math.max(5_000, expMs - Date.now() - 5_000);
    const t = setTimeout(() => refresh.current(), refreshIn);
    return () => clearTimeout(t);
  }, [data?.expiresAt]);

  // Tick para countdown visual.
  useEffect(() => {
    if (!data?.expiresAt) return;
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [data?.expiresAt]);

  useEffect(() => {
    const payload = data?.code || data?.token;
    if (!payload || !canvasRef.current) return;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://wayhome.app";
    const url = `${origin}/admin/checkin?ci=${payload}`;
    QRCode.toCanvas(canvasRef.current, url, {
      width: 280,
      margin: 1,
      color: { dark: "#0a0a0a", light: "#ffffff" },
      errorCorrectionLevel: "M",
    }).catch(() => undefined);
  }, [data?.code, data?.token]);

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    const link = document.createElement("a");
    link.download = `checkin-${orderId.slice(0, 8)}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
  };

  if (error) {
    return (
      <Card className="p-4 text-sm text-muted-foreground">{error}</Card>
    );
  }

  if (!data) {
    return (
      <Card className="flex items-center justify-center p-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  if (data.status !== "paid") {
    return (
      <Card className="p-4 text-sm text-muted-foreground">
        O QR Code de check-in fica disponível assim que o pagamento for confirmado.
      </Card>
    );
  }

  const done = !!data.checkedInAt;
  const remaining = data.expiresAt
    ? Math.max(0, Math.round((new Date(data.expiresAt).getTime() - now) / 1000))
    : null;

  return (
    <Card className="space-y-4 p-5 sm:p-6">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <QrIcon className="h-4 w-4" /> QR Code de check-in
      </div>

      <div className="flex flex-col items-center gap-3">
        <div className="rounded-xl bg-white p-3 shadow-sm">
          <canvas ref={canvasRef} className="block" />
        </div>
        <p className="text-center text-xs text-muted-foreground">
          Apresente este QR Code na recepção/portaria para validar sua entrada.
        </p>
        <code className="rounded-md border bg-muted/40 px-3 py-1.5 font-mono text-[11px] tracking-wider">
          {data.token.slice(0, 8).toUpperCase()}-{data.token.slice(8, 16).toUpperCase()}
        </code>
        {!done && remaining !== null && (
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <RefreshCw className="h-3 w-3" />
            Código renova em <span className="font-mono">{remaining}s</span>
          </div>
        )}
      </div>

      {done ? (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          Check-in realizado em{" "}
          {new Date(data.checkedInAt!).toLocaleString("pt-BR")}
        </div>
      ) : (
        <Button variant="outline" size="sm" onClick={download} className="w-full">
          <Download className="mr-2 h-4 w-4" /> Baixar QR Code
        </Button>
      )}
    </Card>
  );
}
