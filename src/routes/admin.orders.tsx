import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/orders")({ component: OrdersList });

const STATUS_COLORS: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  cancelled: "bg-red-100 text-red-700",
  refunded: "bg-blue-100 text-blue-700",
};

type OrderRow = {
  id: string;
  created_at: string;
  customer_email: string | null;
  customer_name: string | null;
  total_cents: number;
  currency: string;
  status: string;
  payment_provider: string | null;
};

const ORDER_COLUMNS =
  "id,created_at,customer_email,customer_name,total_cents,currency,status,payment_provider";

function OrdersList() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [filter, setFilter] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let q = supabase
          .from("orders")
          .select(ORDER_COLUMNS)
          .order("created_at", { ascending: false })
          .limit(200);
        if (filter) q = q.eq("status", filter);
        const { data, error } = await q;
        if (cancelled) return;
        if (error) throw error;
        setOrders((data ?? []) as unknown as OrderRow[]);
      } catch (e) {
        if (cancelled) return;
        console.error("[admin/orders]", e);
        setOrders([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filter]);

  return (
    <div className="p-4 md:p-8 max-w-6xl">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6">
        <h1 className="text-2xl md:text-3xl font-bold">Pedidos</h1>
        <select
          className="border rounded px-3 h-10 w-full md:w-auto"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">Todos</option>
          <option value="pending">Pendentes</option>
          <option value="paid">Pagos</option>
          <option value="cancelled">Cancelados</option>
          <option value="refunded">Reembolsados</option>
        </select>
      </div>

      {/* Desktop: tabela */}
      <div className="hidden md:block bg-card border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left p-3">Data</th>
              <th className="text-left p-3">Cliente</th>
              <th className="text-left p-3">Total</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Provider</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t hover:bg-accent/30">
                <td className="p-3 text-xs">{new Date(o.created_at).toLocaleString("pt-BR")}</td>
                <td className="p-3">{o.customer_email}</td>
                <td className="p-3 font-mono">
                  {o.currency} {(o.total_cents / 100).toFixed(2)}
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${STATUS_COLORS[o.status] ?? "bg-muted"}`}>
                    {o.status}
                  </span>
                </td>
                <td className="p-3 text-xs">{o.payment_provider ?? "—"}</td>
                <td className="p-3">
                  <Link
                    to="/admin/orders/$id"
                    params={{ id: o.id }}
                    className="text-primary hover:underline"
                  >
                    Ver →
                  </Link>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground">
                  Nenhum pedido.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile: cards */}
      <div className="md:hidden space-y-3">
        {orders.map((o) => (
          <Link
            key={o.id}
            to="/admin/orders/$id"
            params={{ id: o.id }}
            className="block bg-card border rounded-lg p-4 hover:bg-accent/30 active:bg-accent/50 transition-colors"
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">
                  {o.customer_name || o.customer_email || "—"}
                </div>
                {o.customer_name && o.customer_email && (
                  <div className="text-xs text-muted-foreground truncate">
                    {o.customer_email}
                  </div>
                )}
              </div>
              <span
                className={`shrink-0 px-2 py-1 rounded text-xs ${STATUS_COLORS[o.status] ?? "bg-muted"}`}
              >
                {o.status}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{new Date(o.created_at).toLocaleString("pt-BR")}</span>
              <span className="font-mono text-foreground">
                {o.currency} {(o.total_cents / 100).toFixed(2)}
              </span>
            </div>
            {o.payment_provider && (
              <div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                {o.payment_provider}
              </div>
            )}
          </Link>
        ))}
        {orders.length === 0 && (
          <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground text-sm">
            Nenhum pedido.
          </div>
        )}
      </div>
    </div>
  );
}