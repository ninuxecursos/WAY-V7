import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createHash, randomUUID } from "crypto";

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function get(obj: any, path: string): any {
  return path.split(".").reduce((acc, k) => (acc == null ? acc : acc[k]), obj);
}

// Substitui {{ var.path }} e blocos {{#each items}}...{{/each}}
export function renderTemplate(html: string, ctx: Record<string, any>): string {
  // each blocks
  html = html.replace(/\{\{\s*#each\s+([\w.]+)\s*\}\}([\s\S]*?)\{\{\s*\/each\s*\}\}/g, (_, path: string, body: string) => {
    const arr = get(ctx, path);
    if (!Array.isArray(arr)) return "";
    return arr.map((item) => body.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_m, k: string) => {
      if (k.startsWith("this.")) return escapeHtml(get(item, k.slice(5)) ?? "");
      if (k === "this") return escapeHtml(item ?? "");
      return escapeHtml(get({ ...ctx, this: item }, k) ?? "");
    })).join("");
  });
  // simple vars
  html = html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_m, k: string) => escapeHtml(get(ctx, k) ?? ""));
  return html;
}

export function defaultReceiptTemplate(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Recibo {{receipt.number}}</title>
<style>{{__styles}}</style></head><body>
<header class="r-head">
  <div><h1>Way Home</h1><p>Hospedagem Tomorrowland Brasil</p></div>
  <div class="r-num"><strong>RECIBO Nº {{receipt.number}}</strong><br/>Emitido em {{receipt.issued_at}}</div>
</header>
<section class="r-cust">
  <h2>Cliente</h2>
  <p><strong>{{customer.name}}</strong><br/>{{customer.email}}<br/>{{customer.phone}}</p>
</section>
<table class="r-items">
  <thead><tr><th>Descrição</th><th>Qtd</th><th>Unitário</th><th>Total</th></tr></thead>
  <tbody>
    {{#each items}}
      <tr><td>{{this.description}}</td><td>{{this.quantity}}</td><td>{{this.unit_price}}</td><td>{{this.total}}</td></tr>
    {{/each}}
  </tbody>
</table>
<div class="r-total"><strong>TOTAL {{order.currency}} {{order.total}}</strong></div>
<footer class="r-foot">
  <p>Pagamento confirmado em {{order.paid_at}} · Forma: {{order.payment_provider}}</p>
  <p class="r-hash">Verificação: {{receipt.verification_hash}} · {{receipt.verify_url}}</p>
</footer>
</body></html>`;
}

export function defaultReceiptStyles(): string {
  return `body{font-family:Arial,sans-serif;color:#222;max-width:780px;margin:40px auto;padding:24px}
.r-head{display:flex;justify-content:space-between;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:20px}
.r-head h1{margin:0;font-size:24px}
.r-num{text-align:right;font-size:13px}
.r-cust h2{font-size:14px;text-transform:uppercase;color:#666;margin:0 0 6px}
.r-items{width:100%;border-collapse:collapse;margin:24px 0}
.r-items th,.r-items td{border-bottom:1px solid #eee;padding:8px;text-align:left;font-size:14px}
.r-items th{background:#f7f7f7;text-transform:uppercase;font-size:11px;color:#666}
.r-total{text-align:right;font-size:18px;margin:16px 0;padding:12px;background:#f7f7f7}
.r-foot{font-size:12px;color:#666;border-top:1px solid #eee;padding-top:12px;margin-top:24px}
.r-hash{font-family:monospace;font-size:10px;color:#999;word-break:break-all}
@media print{body{margin:0;padding:16px}}`;
}

function fmtMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format((cents ?? 0) / 100);
}
function fmtDate(d?: string | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleString("pt-BR");
}

function nextReceiptNumber(): string {
  const y = new Date().getFullYear();
  const seq = randomUUID().split("-")[0].toUpperCase();
  return `WH-${y}-${seq}`;
}

export async function generateReceiptForOrder(orderId: string, origin: string) {
  const { data: existing } = await supabaseAdmin.from("receipts").select("*").eq("order_id", orderId).maybeSingle();
  if (existing) return existing;

  const { data: order, error: oErr } = await supabaseAdmin.from("orders").select("*").eq("id", orderId).single();
  if (oErr || !order) throw new Error(`Pedido não encontrado: ${oErr?.message}`);
  const { data: items } = await supabaseAdmin.from("order_items").select("*").eq("order_id", orderId);

  const { data: tpl } = await supabaseAdmin.from("receipt_templates").select("*").eq("is_default", true).maybeSingle();
  const html = tpl?.html_template ?? defaultReceiptTemplate();
  const css = tpl?.css_styles ?? defaultReceiptStyles();

  const number = nextReceiptNumber();
  const verification_hash = createHash("sha256")
    .update(`${order.id}|${number}|${order.total_cents}|${order.paid_at ?? ""}`).digest("hex").slice(0, 32);

  const ctx = {
    __styles: css,
    receipt: {
      number,
      issued_at: fmtDate(new Date().toISOString()),
      verification_hash,
      verify_url: `${origin}/recibo/${number}`,
    },
    customer: {
      name: (order.metadata as any)?.customer_name ?? "—",
      email: order.customer_email,
      phone: (order.metadata as any)?.customer_phone ?? "",
    },
    order: {
      total: fmtMoney(order.total_cents, order.currency),
      currency: order.currency,
      paid_at: fmtDate(order.paid_at),
      payment_provider: order.payment_provider ?? "—",
    },
    items: (items ?? []).map((it: any) => ({
      description: it.description,
      quantity: it.quantity,
      unit_price: fmtMoney(it.unit_price_cents, order.currency),
      total: fmtMoney(it.total_cents, order.currency),
    })),
  };

  const html_snapshot = renderTemplate(html, ctx);

  const { data: receipt, error: rErr } = await supabaseAdmin.from("receipts").insert({
    order_id: orderId,
    template_id: tpl?.id ?? null,
    number,
    html_snapshot,
    verification_hash,
  } as any).select().single();
  if (rErr) throw new Error(`Falha ao salvar recibo: ${rErr.message}`);
  return receipt;
}