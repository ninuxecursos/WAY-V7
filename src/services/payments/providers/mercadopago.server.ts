import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentGatewayConfig,
  PaymentProvider,
} from "../types";

/**
 * Mercado Pago — Checkout Pro (preference).
 * Suporta PIX, cartão e boleto via página hospedada.
 */
export const mercadoPagoProvider: PaymentProvider = {
  id: "mercadopago",
  supports: ["pix", "credit_card", "boleto"],
  async createPayment(
    input: CreatePaymentInput,
    gateway: PaymentGatewayConfig,
  ): Promise<CreatePaymentResult> {
    const cfg = (gateway.config ?? {}) as Record<string, unknown>;
    const token = (cfg as { access_token?: string }).access_token;
    if (!token) throw new Error("Mercado Pago: access_token ausente em config.");

    const enabledMethods = Array.isArray((cfg as any).enabled_methods) && (cfg as any).enabled_methods.length > 0
      ? ((cfg as any).enabled_methods as string[])
      : ["pix", "credit_card"];
    if (!enabledMethods.includes(input.paymentMethod)) {
      throw new Error(`Método "${input.paymentMethod}" não está habilitado neste gateway.`);
    }

    // MP types: pix -> bank_transfer, boleto -> ticket, credit_card -> credit_card
    const allowedTypes = new Set(
      enabledMethods.flatMap((m) =>
        m === "pix" ? ["bank_transfer"] :
        m === "boleto" ? ["ticket"] :
        m === "credit_card" ? ["credit_card", "debit_card"] : []
      )
    );
    const excluded: { id: string }[] = ["bank_transfer", "ticket", "credit_card", "debit_card"]
      .filter((t) => !allowedTypes.has(t))
      .map((id) => ({ id }));

    const installmentsAllowed = input.paymentMethod === "credit_card"
      && (cfg as any).credit_card_installments_enabled !== false;
    const maxInstallments = installmentsAllowed
      ? Math.min(input.installments, Number((cfg as any).installments_max ?? 10))
      : 1;

    const body = {
      items: [
        {
          id: input.orderId,
          title: input.description,
          quantity: 1,
          currency_id: input.currency,
          unit_price: input.amountCents / 100,
        },
      ],
      payer: { email: input.customerEmail, name: input.customerName },
      external_reference: input.orderId,
      back_urls: {
        success: input.successUrl,
        failure: input.failureUrl,
        pending: input.pendingUrl,
      },
      auto_return: "approved",
      notification_url: input.notificationUrl,
      payment_methods: {
        excluded_payment_types: excluded,
        installments: maxInstallments,
      },
    };

    const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(`Mercado Pago [${res.status}]: ${JSON.stringify(json)}`);

    const checkoutUrl = gateway.is_test ? json.sandbox_init_point : json.init_point;
    return { checkoutUrl, externalId: json.id ?? null, rawResponse: json };
  },
};