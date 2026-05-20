import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { ShoppingBag, CalendarDays, ArrowRight } from "lucide-react";
import { useT, useFormatters } from "@/components/i18n/LocaleProvider";

export const Route = createFileRoute("/conta/")({
  component: AccountHome,
});

function AccountHome() {
  const { user } = useAuth();
  const t = useT();
  const { formatDate } = useFormatters();
  const [stats, setStats] = useState<{ orders: number; paid: number; total: number; last: string | null }>({
    orders: 0, paid: 0, total: 0, last: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("get_customer_stats", { _user_id: user.id }).then(({ data }) => {
      const row = (data as Array<{ orders_count: number; paid_orders_count: number; total_spent_cents: number; last_order_at: string | null }> | null)?.[0];
      if (row) {
        setStats({
          orders: Number(row.orders_count ?? 0),
          paid: Number(row.paid_orders_count ?? 0),
          total: Number(row.total_spent_cents ?? 0),
          last: row.last_order_at,
        });
      }
      setLoading(false);
    });
  }, [user]);

  const name = (user?.user_metadata?.display_name as string | undefined) || user?.email?.split("@")[0] || "viajante";

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm text-muted-foreground">{t("account.dashboard.hello")}</p>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight mt-1">
          {name} <span className="text-brand">.</span>
        </h1>
        <p className="mt-2 text-muted-foreground">{t("account.dashboard.welcomeBack")}</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatCard icon={<ShoppingBag size={18} />} label={t("account.dashboard.orders")} value={loading ? "—" : String(stats.orders)} />
        <StatCard icon={<CalendarDays size={18} />} label={t("account.dashboard.lastOrder")} value={loading ? "—" : (stats.last ? formatDate(stats.last) : "—")} />
      </div>

      <Card className="p-5 bg-gradient-to-br from-[#1a0710] to-[#0f0f0f] border-white/10 text-white">
        <h2 className="font-display text-xl font-bold">{t("account.dashboard.ctaTitle")}</h2>
        <p className="mt-1 text-sm text-white/70">{t("account.dashboard.ctaDesc")}</p>
        <Link to="/reservation" className="mt-4 inline-flex items-center gap-2 text-brand font-semibold text-sm hover:underline">
          {t("account.dashboard.ctaButton")} <ArrowRight size={14} />
        </Link>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <QuickLink to="/conta/pedidos" title={t("account.dashboard.myOrdersTitle")} desc={t("account.dashboard.myOrdersDesc")} />
        <QuickLink to="/conta/perfil" title={t("account.dashboard.myProfileTitle")} desc={t("account.dashboard.myProfileDesc")} />
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-widest">
        {icon} {label}
      </div>
      <div className="mt-2 font-display text-2xl font-extrabold">{value}</div>
    </Card>
  );
}

function QuickLink({ to, title, desc }: { to: "/conta/pedidos" | "/conta/perfil"; title: string; desc: string }) {
  return (
    <Link to={to} className="group">
      <Card className="p-4 transition-colors hover:border-brand/40">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display font-bold">{title}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
          </div>
          <ArrowRight size={16} className="text-muted-foreground group-hover:text-brand transition-colors" />
        </div>
      </Card>
    </Link>
  );
}
