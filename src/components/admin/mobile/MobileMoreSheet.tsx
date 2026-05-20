/**
 * Bottom sheet acionado pelo botão "Mais" da bottom navigation.
 * Mostra todos os itens que não cabem nos 4 atalhos fixos.
 */
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { ADMIN_NAV, BOTTOM_NAV, isActivePath } from "./admin-nav";

export function MobileMoreSheet({
  open,
  onOpenChange,
  currentPath,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentPath: string;
}) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const close = () => onOpenChange(false);
  const fixed = new Set(BOTTOM_NAV.map((i) => i.to));
  const items = ADMIN_NAV.flatMap((g) => g.items).filter((i) => !fixed.has(i.to));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        data-admin="true"
        className="p-0 max-h-[85vh] rounded-t-2xl bg-[var(--admin-sidebar)] text-[var(--admin-sidebar-fg)] border-t border-[var(--admin-sidebar-border)] [&>button]:hidden"
      >
        <div className="mx-auto mt-2 mb-1 h-1 w-10 rounded-full bg-muted-foreground/30" aria-hidden />
        <div className="px-4 pt-2 pb-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Mais opções
          </div>
        </div>
        <div
          className="overflow-y-auto px-2 pb-3"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}
        >
          <ul className="grid grid-cols-3 gap-2 p-2">
            {items.map((item) => {
              const active = isActivePath(currentPath, item.to);
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={close}
                    className={[
                      "flex flex-col items-center justify-center gap-1.5 rounded-xl border border-transparent p-3 min-h-[88px] text-center transition-colors",
                      active
                        ? "bg-[var(--admin-sidebar-active)] text-foreground"
                        : "bg-card/40 text-[var(--admin-sidebar-fg)] hover:bg-[var(--admin-sidebar-active)]/60 hover:text-foreground",
                    ].join(" ")}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="text-[11px] leading-tight font-medium line-clamp-2">{item.label}</span>
                  </Link>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                onClick={async () => {
                  try { await signOut(); } catch (e) { console.error("[admin/signout]", e); }
                  close();
                  navigate({ to: "/" });
                }}
                className="w-full flex flex-col items-center justify-center gap-1.5 rounded-xl border border-transparent p-3 min-h-[88px] text-center bg-card/40 text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut className="h-5 w-5" />
                <span className="text-[11px] leading-tight font-medium">Sair</span>
              </button>
            </li>
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  );
}