import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { PublicErrorBoundary } from "@/components/errors/PublicErrorBoundary";

export const Route = createFileRoute("/recibo/$number")({
  head: ({ params }) => ({ meta: [{ title: `Recibo ${params.number} — Way Home` }, { name: "robots", content: "noindex" }] }),
  component: ReceiptViewer,
  errorComponent: ({ error, reset }) => (
    <PublicErrorBoundary error={error} reset={reset} title="Erro ao carregar recibo" />
  ),
});

function ReceiptViewer() {
  const { number } = Route.useParams();
  const [r, setR] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // fix(B3): tratar erro/RLS — antes ficava "Carregando..." para sempre.
      try {
        const { data, error } = await supabase
          .from("receipts").select("*").eq("number", number).maybeSingle();
        if (cancelled) return;
        if (error) throw error;
        if (!data) setNotFound(true); else setR(data);
      } catch (e) {
        if (cancelled) return;
        console.error("[recibo]", e);
        setNotFound(true);
      }
    })();
    return () => { cancelled = true; };
  }, [number]);

  if (notFound) return <div className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Recibo não encontrado.</p></div>;
  if (!r) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="bg-card border-b p-3 flex justify-between items-center print:hidden">
        <div className="text-sm">Recibo <strong>{r.number}</strong> · verificação <code className="text-xs">{r.verification_hash}</code></div>
        <Button size="sm" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" />Imprimir / Salvar PDF</Button>
      </div>
      <iframe title="recibo" srcDoc={r.html_snapshot ?? ""} className="w-full" style={{ height: "calc(100vh - 56px)", border: 0, background: "white" }} />
    </div>
  );
}