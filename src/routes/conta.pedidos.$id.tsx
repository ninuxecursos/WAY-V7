import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText, Star } from "lucide-react";
import { OrderTimeline } from "@/components/account/OrderTimeline";
import { OrderCheckinQR } from "@/components/account/OrderCheckinQR";

export const Route = createFileRoute("/conta/pedidos/$id")({
  component: OrderDetail,
});

type Order = { id: string; status: string; total_cents: number; currency: string; created_at: string; paid_at: string | null; customer_email: string; checked_in_at: string | null };
type Item = { id: string; description: string; quantity: number; unit_price_cents: number; total_cents: number };
type Receipt = { number: string; pdf_url: string | null };

const fmt = (cents: number, c = "BRL") =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: c }).format(cents / 100);

const statusLabel: Record<string, string> = {
  paid: "Pago", pending: "Pendente", failed: "Falhou", canceled: "Cancelado", refunded: "Reembolsado",
};

function OrderDetail() {
  const { id } = Route.useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: o }, { data: it }, { data: rc }] = await Promise.all([
        supabase.from("orders").select("id,status,total_cents,currency,created_at,paid_at,customer_email,checked_in_at").eq("id", id).maybeSingle(),
        supabase.from("order_items").select("id,description,quantity,unit_price_cents,total_cents").eq("order_id", id),
        supabase.from("receipts").select("number,pdf_url").eq("order_id", id).maybeSingle(),
      ]);
      setOrder((o as Order) ?? null);
      setItems((it as Item[]) ?? []);
      setReceipt((rc as Receipt) ?? null);
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (!order) return <p className="text-sm text-muted-foreground">Pedido não encontrado.</p>;

  return (
    <div className="space-y-6">
      <Link to="/conta/pedidos" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft size={14} /> Voltar
      </Link>

      <header>
        <p className="font-mono text-xs text-muted-foreground">Pedido #{order.id.slice(0, 8)}</p>
        <div className="mt-1 flex items-center gap-3 flex-wrap">
          <h1 className="font-display text-2xl md:text-3xl font-extrabold">{fmt(order.total_cents, order.currency)}</h1>
          <Badge>{statusLabel[order.status] ?? order.status}</Badge>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Criado em {new Date(order.created_at).toLocaleString("pt-BR")}
          {order.paid_at && ` · Pago em ${new Date(order.paid_at).toLocaleString("pt-BR")}`}
        </p>
      </header>

      <Card className="p-5">
        <h2 className="font-display font-bold mb-3">Itens</h2>
        <div className="space-y-3">
          {items.map((it) => (
            <div key={it.id} className="flex items-start justify-between gap-3 text-sm">
              <div className="flex-1 min-w-0">
                <p className="font-medium">{it.description}</p>
                <p className="text-xs text-muted-foreground">{it.quantity}× {fmt(it.unit_price_cents, order.currency)}</p>
              </div>
              <p className="font-semibold">{fmt(it.total_cents, order.currency)}</p>
            </div>
          ))}
          {items.length === 0 && <p className="text-sm text-muted-foreground">Nenhum item.</p>}
        </div>
      </Card>

      {receipt && (
        <Card className="p-5">
          <h2 className="font-display font-bold mb-3 flex items-center gap-2"><FileText size={16} /> Recibo</h2>
          <p className="text-sm text-muted-foreground mb-3">Número: <span className="font-mono">{receipt.number}</span></p>
          <Button asChild variant="outline" size="sm">
            <Link to="/recibo/$number" params={{ number: receipt.number }}>Ver recibo</Link>
          </Button>
        </Card>
      )}

      <Card className="p-5">
        <h2 className="font-display font-bold mb-4">Status da reserva</h2>
        <OrderTimeline
          status={order.status}
          createdAt={order.created_at}
          paidAt={order.paid_at}
        />
      </Card>

      {order.status === "paid" && <OrderCheckinQR orderId={order.id} />}

      {order.status === "paid" && order.checked_in_at && (
        <Card className="p-5 bg-gradient-to-br from-brand/10 to-transparent border-brand/30">
          <h2 className="font-display font-bold mb-2 flex items-center gap-2">
            <Star size={16} className="text-brand fill-brand" /> Como foi sua experiência?
          </h2>
          <p className="text-sm text-muted-foreground mb-3">
            Sua avaliação ajuda outros festivaleiros a confiarem na Way Home.
          </p>
          <Button asChild size="sm" className="bg-brand text-brand-foreground hover:bg-brand/90">
            <Link to="/avaliar/$orderId" params={{ orderId: order.id }}>Avaliar minha estadia</Link>
          </Button>
        </Card>
      )}

      {order.status === "paid" && !order.checked_in_at && (
        <Card className="p-5 border-dashed">
          <h2 className="font-display font-bold mb-2 flex items-center gap-2">
            <Star size={16} className="text-muted-foreground" /> Avaliação liberada após o check-in
          </h2>
          <p className="text-sm text-muted-foreground">
            Assim que sua presença for confirmada no evento, liberamos o formulário de avaliação
            automaticamente.
          </p>
        </Card>
      )}
    </div>
  );
}
