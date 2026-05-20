import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Loader2,
  History,
  ScanLine,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  validateCheckin,
  validateCheckinByOrderId,
  searchOrdersForCheckin,
  recentCheckins,
  type CheckinResult,
} from "@/lib/checkin.functions";

// Lazy-load do scanner: carrega ~120 KB de WASM/zbar só quando o admin abre a tela.
// Mantém o bundle inicial leve para todas as outras rotas do painel.
const Scanner = lazy(() =>
  import("@yudiel/react-qr-scanner").then((m) => ({ default: m.Scanner })),
);

export const Route = createFileRoute("/admin/checkin")({
  head: () => ({
    meta: [
      { title: "Validação / Check-in — Admin Way Home" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CheckinPage,
});

function parseToken(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  // Suporta token puro ou URL contendo ?ci=TOKEN ou /checkin/TOKEN
  try {
    const u = new URL(value);
    const ci = u.searchParams.get("ci") || u.searchParams.get("token");
    if (ci) return ci;
    const segs = u.pathname.split("/").filter(Boolean);
    const last = segs[segs.length - 1];
    if (last && /^[A-Za-z0-9_-]{8,128}$/.test(last)) return last;
  } catch {
    // não é URL
  }
  return /^[A-Za-z0-9_-]{8,128}$/.test(value) ? value : null;
}

function getCheckinErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String((error as any)?.message ?? "");
  return message || "Check-in indisponível no momento.";
}

function getSetupError(data: unknown): string | null {
  if (!data || typeof data !== "object" || !("setupError" in data)) return null;
  const value = (data as { setupError?: unknown }).setupError;
  return typeof value === "string" ? value : null;
}

function CheckinPage() {
  const validateFn = useServerFn(validateCheckin);
  const validateByIdFn = useServerFn(validateCheckinByOrderId);
  const searchFn = useServerFn(searchOrdersForCheckin);
  const recentFn = useServerFn(recentCheckins);

  const [cameraOn, setCameraOn] = useState(false);
  const [result, setResult] = useState<CheckinResult | null>(null);
  const [search, setSearch] = useState("");
  const lastScanRef = useRef<{ token: string; at: number } | null>(null);

  const recent = useQuery({
    queryKey: ["checkin-recent"],
    queryFn: async () => {
      try {
        return await recentFn();
      } catch (error) {
        return { rows: [], setupError: getCheckinErrorMessage(error) };
      }
    },
    refetchInterval: 30_000,
    retry: false,
  });

  const validateMutation = useMutation({
    mutationFn: (token: string) => validateFn({ data: { token } }),
    onSuccess: (data) => {
      setResult(data);
      if (data.status === "ok") {
        toast.success("Check-in realizado!");
        if (navigator.vibrate) navigator.vibrate(100);
        recent.refetch();
      } else if (data.status === "already") {
        toast.warning("QR já utilizado.");
      } else if (data.status === "unpaid") {
        toast.error("Pedido não está pago.");
      } else {
        toast.error("QR inválido.");
      }
    },
    onError: (e: any) => {
      toast.error(e?.message ?? "Erro ao validar.");
    },
  });

  const validateByIdMutation = useMutation({
    mutationFn: (orderId: string) => validateByIdFn({ data: { orderId } }),
    onSuccess: (data) => {
      setResult(data);
      if (data.status === "ok") {
        toast.success("Check-in realizado!");
        recent.refetch();
      } else if (data.status === "already") {
        toast.warning("Pedido já fez check-in.");
      } else if (data.status === "unpaid") {
        toast.error("Pedido não está pago.");
      } else {
        toast.error("Pedido inválido.");
      }
    },
    onError: (e: any) => {
      toast.error(e?.message ?? "Erro ao validar pedido.");
    },
  });

  const searchQ = useQuery({
    queryKey: ["checkin-search", search],
    queryFn: async () => {
      try {
        return await searchFn({ data: { q: search } });
      } catch (error) {
        return { rows: [], setupError: getCheckinErrorMessage(error) };
      }
    },
    enabled: search.trim().length >= 2,
    retry: false,
  });

  const searchSetupError = getSetupError(searchQ.data);
  const recentSetupError = getSetupError(recent.data);

  const handleDetected = (raw: string) => {
    const token = parseToken(raw);
    if (!token) {
      toast.error("Conteúdo do QR não reconhecido.");
      return;
    }
    const now = Date.now();
    if (lastScanRef.current && lastScanRef.current.token === token && now - lastScanRef.current.at < 4000) return;
    lastScanRef.current = { token, at: now };
    validateMutation.mutate(token);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-2 sm:p-4">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Validação / Check-in</h1>
        <p className="text-sm text-muted-foreground">
          Leia o QR Code do hóspede com a câmera ou busque manualmente. Funciona em celular e tablet.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Scanner */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 p-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ScanLine className="h-4 w-4" /> Leitor de QR
            </div>
            <Button
              size="sm"
              variant={cameraOn ? "outline" : "default"}
              onClick={() => setCameraOn((v) => !v)}
            >
              {cameraOn ? (
                <>
                  <CameraOff className="mr-1.5 h-4 w-4" /> Parar
                </>
              ) : (
                <>
                  <Camera className="mr-1.5 h-4 w-4" /> Iniciar câmera
                </>
              )}
            </Button>
          </div>

          <div className="relative aspect-square w-full bg-black">
            {cameraOn ? (
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-white/60">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                }
              >
                <Scanner
                  onScan={(codes) => {
                    if (codes && codes.length > 0) handleDetected(codes[0].rawValue);
                  }}
                  onError={(err) => {
                    console.error("Scanner error", err);
                    toast.error("Não foi possível acessar a câmera.");
                    setCameraOn(false);
                  }}
                  constraints={{ facingMode: "environment" }}
                  styles={{ container: { width: "100%", height: "100%" } }}
                  scanDelay={500}
                />
              </Suspense>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-white/60">
                <Camera className="h-10 w-10" />
                <p className="text-sm">Toque em "Iniciar câmera" para começar</p>
              </div>
            )}
          </div>
        </Card>

        {/* Resultado */}
        <ResultPanel result={result} loading={validateMutation.isPending || validateByIdMutation.isPending} />
      </div>

      {/* Busca manual */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Search className="h-4 w-4" /> Busca manual
        </div>
        <div className="relative">
          <Input
            placeholder="ID do pedido, e-mail ou nome do hóspede"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {searchQ.isFetching && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        {search.trim().length >= 2 && (
          <div className="divide-y divide-border/60 rounded-md border border-border/60">
            {searchSetupError && (
              <p className="flex items-start gap-2 p-3 text-sm text-amber-700 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {searchSetupError}
              </p>
            )}
            {(searchQ.data?.rows ?? []).length === 0 && !searchQ.isFetching && (
              <p className="p-3 text-sm text-muted-foreground">Nenhum pedido encontrado.</p>
            )}
            {(searchQ.data?.rows ?? []).map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{o.customerName || o.customerEmail}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    #{o.id.slice(0, 8)} · {o.customerEmail}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {o.checkedInAt ? (
                    <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      Já check-in
                    </Badge>
                  ) : o.status === "paid" ? (
                    <Badge variant="default">Pago</Badge>
                  ) : (
                    <Badge variant="outline">{o.status}</Badge>
                  )}
                  <Button
                    size="sm"
                    disabled={o.status !== "paid" || !!o.checkedInAt}
                    onClick={() => validateByIdMutation.mutate(o.id)}
                  >
                    Check-in
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Histórico */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <History className="h-4 w-4" /> Últimos check-ins
        </div>
        {recentSetupError && (
          <p className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {recentSetupError}
          </p>
        )}
        {(recent.data?.rows ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum check-in ainda.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {(recent.data?.rows ?? []).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.customerName || r.customerEmail}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    #{r.id.slice(0, 8)} ·{" "}
                    {new Date(r.checkedInAt).toLocaleString("pt-BR")}
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px] uppercase">
                  {r.method || "manual"}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function ResultPanel({
  result,
  loading,
}: {
  result: CheckinResult | null;
  loading: boolean;
}) {
  const tone = useMemo(() => {
    if (!result) return null;
    if (result.status === "ok") return "ok";
    if (result.status === "already") return "warn";
    return "err";
  }, [result]);

  const bg =
    tone === "ok"
      ? "bg-emerald-500/10 border-emerald-500/40"
      : tone === "warn"
        ? "bg-amber-500/10 border-amber-500/40"
        : tone === "err"
          ? "bg-rose-500/10 border-rose-500/40"
          : "bg-muted/30 border-border/60";

  return (
    <Card className={`flex min-h-[300px] flex-col items-center justify-center border-2 p-6 text-center ${bg}`}>
      {loading && <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />}
      {!loading && !result && (
        <>
          <ScanLine className="h-12 w-12 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">Aguardando leitura…</p>
        </>
      )}
      {!loading && result?.status === "ok" && (
        <>
          <CheckCircle2 className="h-16 w-16 text-emerald-600" />
          <h2 className="mt-2 font-display text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
            Presença confirmada
          </h2>
          <p className="mt-1 text-sm">{result.customerName || result.customerEmail}</p>
          <p className="text-xs text-muted-foreground">{result.productLabel}</p>
          <p className="mt-2 font-mono text-[11px] text-muted-foreground">#{result.orderId.slice(0, 8)}</p>
        </>
      )}
      {!loading && result?.status === "already" && (
        <>
          <AlertTriangle className="h-16 w-16 text-amber-600" />
          <h2 className="mt-2 font-display text-xl font-extrabold text-amber-700 dark:text-amber-300">
            QR já utilizado
          </h2>
          <p className="mt-1 text-sm">{result.customerName || result.customerEmail}</p>
          <p className="text-xs text-muted-foreground">
            Check-in em {new Date(result.checkedInAt).toLocaleString("pt-BR")}
          </p>
        </>
      )}
      {!loading && result?.status === "unpaid" && (
        <>
          <XCircle className="h-16 w-16 text-rose-600" />
          <h2 className="mt-2 font-display text-xl font-extrabold text-rose-700 dark:text-rose-300">
            Pedido não pago
          </h2>
          <p className="mt-1 text-sm">Status atual: {result.orderStatus}</p>
          <p className="font-mono text-[11px] text-muted-foreground">#{result.orderId.slice(0, 8)}</p>
        </>
      )}
      {!loading && result?.status === "invalid" && (
        <>
          <XCircle className="h-16 w-16 text-rose-600" />
          <h2 className="mt-2 font-display text-xl font-extrabold text-rose-700 dark:text-rose-300">
            QR inválido
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Esse código não corresponde a nenhum pedido.
          </p>
        </>
      )}
    </Card>
  );
}
