import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  FileText,
  Newspaper,
  Image as ImageIcon,
  Package,
  ShoppingBag,
  Receipt,
  ClipboardList,
  Users2,
  BedDouble,
  ReceiptText,
  CreditCard,
  BarChart3,
  FileCheck,
  FileStack,
  Users,
  Tag,
  Mail,
  PlugZap,
  Inbox,
  MessagesSquare,
  Settings,
  ShieldCheck,
  LogOut,
  ScanLine,
  Sparkles,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/branding/Logo";

type NavItem = { to: string; label: string; icon: React.ComponentType<{ className?: string }> };

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Visão geral",
    items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Conteúdo",
    items: [
      { to: "/admin/pages", label: "Páginas (CMS)", icon: FileText },
      { to: "/admin/blog", label: "Blog", icon: Newspaper },
      { to: "/admin/media", label: "Mídia", icon: ImageIcon },
    ],
  },
  {
    label: "Vendas",
    items: [
      { to: "/admin/products", label: "Produtos", icon: Package },
      { to: "/admin/orders", label: "Pedidos", icon: ShoppingBag },
      { to: "/admin/checkin", label: "Check-in (QR)", icon: ScanLine },
      { to: "/admin/reservations", label: "Reservas", icon: ClipboardList },
      { to: "/admin/groups", label: "Grupos Galera", icon: Users2 },
      { to: "/admin/coupons", label: "Cupons", icon: Tag },
      { to: "/admin/rooms", label: "Quartos", icon: BedDouble },
      { to: "/admin/receipts", label: "Recibos", icon: Receipt },
      { to: "/admin/receipt-templates", label: "Modelos de recibo", icon: ReceiptText },
      { to: "/admin/gateways", label: "Gateways", icon: CreditCard },
      { to: "/admin/finance", label: "Financeiro", icon: BarChart3 },
      { to: "/admin/fiscal", label: "Fiscal (NF-e/NFS-e)", icon: FileCheck },
      { to: "/admin/fiscal-invoices", label: "Notas emitidas", icon: FileStack },
    ],
  },
  {
    label: "Clientes",
    items: [
      { to: "/admin/customers", label: "Clientes", icon: Users },
      { to: "/admin/segments", label: "Segmentos", icon: Tag },
    ],
  },
  {
    label: "Comunicação",
    items: [
      { to: "/admin/email-templates", label: "E-mails (templates)", icon: Mail },
      { to: "/admin/email-providers", label: "Provedores", icon: PlugZap },
      { to: "/admin/email-outbox", label: "Caixa de saída", icon: Inbox },
      { to: "/admin/messages", label: "Mensagens (contato)", icon: MessagesSquare },
    ],
  },
  {
    label: "Sistema",
    items: [
      { to: "/admin/settings", label: "Configurações", icon: Settings },
      { to: "/admin/ai-providers", label: "Provedores de IA", icon: Sparkles },
      { to: "/admin/security", label: "Segurança (2FA)", icon: ShieldCheck },
      { to: "/admin/audit", label: "Auditoria", icon: ShieldCheck },
    ],
  },
];

export function AdminSidebar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const isActive = (to: string) => {
    if (to === "/admin") return path === "/admin";
    return path === to || path.startsWith(to + "/");
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-[var(--admin-sidebar-border)] bg-[var(--admin-sidebar)] text-[var(--admin-sidebar-fg)]">
      <SidebarHeader className="px-4 py-4 border-b border-[var(--admin-sidebar-border)]">
        <Link to="/admin" className="flex items-center gap-2 min-w-0" aria-label="Way Home admin">
          {collapsed ? (
            <Logo slot="admin" height={26} />
          ) : (
            <div className="min-w-0 flex flex-col">
              <Logo slot="admin" height={26} />
              <span className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">Painel admin</span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        {GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            {!collapsed && (
              <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                {group.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
                        <Link
                          to={item.to}
                          className={[
                            "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
                            active
                              ? "bg-[var(--admin-sidebar-active)] text-foreground font-medium"
                              : "text-[var(--admin-sidebar-fg)] hover:bg-[var(--admin-sidebar-active)]/60 hover:text-foreground",
                          ].join(" ")}
                        >
                          <item.icon className="h-4 w-4 shrink-0" />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-[var(--admin-sidebar-border)] p-3">
        {!collapsed ? (
          <div className="flex items-center gap-2 min-w-0">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-muted text-foreground text-xs font-semibold shrink-0">
              {(user?.email ?? "?").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium truncate">{user?.email ?? "—"}</div>
              <div className="text-[10px] text-muted-foreground">Administrador</div>
            </div>
            <button
              type="button"
              onClick={async () => {
                // fix(B2): tratar falha do logout — sempre navegar mesmo em erro.
                try { await signOut(); } catch (e) { console.error("[admin/signout]", e); }
                navigate({ to: "/" });
              }}
              className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Sair"
              title="Sair"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={async () => {
              try { await signOut(); } catch (e) { console.error("[admin/signout]", e); }
              navigate({ to: "/" });
            }}
            className="grid h-8 w-8 mx-auto place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Sair"
            title="Sair"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}