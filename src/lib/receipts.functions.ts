import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateReceiptForOrder } from "./receipts.server";
import { withErrorLogging } from "./server-fn-error";

export const issueReceipt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orderId: z.string().uuid(), origin: z.string().url() }).parse(d))
  .handler(withErrorLogging("issueReceipt", async ({ data, context }) => {
    // Permissão: admin ou financeiro
    const { data: roles } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId);
    const allowed = (roles ?? []).some((r: any) => ["super_admin", "admin", "financeiro"].includes(r.role));
    if (!allowed) throw new Error("Sem permissão para emitir recibos.");
    const r = await generateReceiptForOrder(data.orderId, data.origin);
    return { number: r.number, id: r.id };
  }));

export const previewReceiptTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    html: z.string().max(50000),
    css: z.string().max(20000).optional(),
  }).parse(d))
  .handler(withErrorLogging("previewReceiptTemplate", async ({ data }) => {
    const { renderTemplate } = await import("./receipts.server");
    const sample = {
      __styles: data.css ?? "",
      receipt: { number: "WH-2026-PREVIEW", issued_at: "12/05/2026 14:30", verification_hash: "abc123…", verify_url: "https://exemplo/recibo/WH-2026-PREVIEW" },
      customer: { name: "João da Silva", email: "joao@exemplo.com", phone: "(11) 99999-0000" },
      order: { total: "R$ 1.250,00", currency: "BRL", paid_at: "12/05/2026 14:25", payment_provider: "mercadopago" },
      items: [
        { description: "Suíte Premium 4 noites", quantity: 1, unit_price: "R$ 1.000,00", total: "R$ 1.000,00" },
        { description: "Transfer aeroporto", quantity: 1, unit_price: "R$ 250,00", total: "R$ 250,00" },
      ],
    };
    return { html: renderTemplate(data.html, sample) };
  }));