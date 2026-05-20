import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldCheck, Tag, X, Loader2 } from "lucide-react";

import { ReservationShell } from "@/components/reservation/ReservationShell";
import { OrderSummary } from "@/components/reservation/OrderSummary";
import { StepActions } from "@/components/reservation/StepActions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  PaymentMethodPicker,
  type PaymentMethod,
} from "@/components/reservation/PaymentMethodPicker";
import { PaymentBreakdown } from "@/components/reservation/PaymentBreakdown";
import { ExperienceRules } from "@/components/reservation/ExperienceRules";
import { BricksCheckout } from "@/components/reservation/BricksCheckout";
import { useReservation } from "@/hooks/use-reservation";
import { useRedirectIfIncomplete } from "@/hooks/use-redirect-if-incomplete";
import { validatePromoCoupon } from "@/lib/promo-coupons.functions";
import { prepareOrderForCheckout } from "@/lib/payments.functions";
import { supabase } from "@/integrations/supabase/client";
import {
  computeBreakdown,
  DEFAULT_FEES,
  formatBRL,
  readFeesFromGateway,
} from "@/lib/payment-fees";
import { createCheckout } from "@/lib/checkout.functions";
import { toAppError } from "@/lib/errors";
import { useT } from "@/components/i18n/LocaleProvider";
import { RequireAuth } from "@/components/auth/RequireAuth";


export const Route = createFileRoute("/reservation/checkout")({
  head: () => ({
    meta: [
      { title: "Pagamento — Way Home" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <CheckoutStep />
    </RequireAuth>
  ),
});

function CheckoutStep() {
  const t = useT();
  const { state } = useReservation();
  const checkoutFn = useServerFn(createCheckout);
  const validatePromoFn = useServerFn(validatePromoCoupon);

  const prepareOrderFn = useServerFn(prepareOrderForCheckout);

  useRedirectIfIncomplete("checkout");

  const [method, setMethod] = useState<PaymentMethod>("pix");
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discountCents: number } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  // Carrega taxas do gateway ativo
  const feesQuery = useQuery({
    queryKey: ["gateway-fees", state.gatewayId ?? "default"],
    queryFn: async () => {
      const base = supabase
        .from("payment_gateways")
        .select("config")
        .eq("active", true)
        .order("priority", { ascending: true })
        .limit(1);
      const { data } = state.gatewayId
        ? await supabase
            .from("payment_gateways")
            .select("config")
            .eq("id", state.gatewayId)
            .maybeSingle()
        : await base.maybeSingle();
      return readFeesFromGateway((data as { config?: unknown } | null)?.config);
    },
  });
  const fees = feesQuery.data ?? DEFAULT_FEES;

  const baseCents = (state.modality?.priceCents ?? 0) * (state.participant?.quantity ?? 1);
  const breakdown = useMemo(() => computeBreakdown(baseCents, fees), [baseCents, fees]);

  const total = method === "pix" ? breakdown.pixCents : breakdown.cardCents;
  const promoDiscount = promo?.discountCents ?? 0;
  const totalAfterPromo = Math.max(0, total - promoDiscount);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!state.modality || !state.participant) throw new Error("Dados incompletos.");
      const res = await checkoutFn({
        data: {
          productSlug: state.modality.productSlug,
          quantity: state.participant.quantity,
          customerEmail: state.participant.email,
          customerName: state.participant.name,
          customerPhone: state.participant.whatsapp || undefined,
          customerDocument: state.participant.cpf || undefined,
          participantId: state.participant.participantId,
          reservationType: state.modality.kind,
          paymentMethod: method,
          installments: 1, // Bricks lida com parcelas no front
          gatewayId: state.gatewayId,
          groupCouponCode: state.participant.groupCouponCode || undefined,
          isGroupHolder: state.participant.isGroupHolder ?? undefined,
          groupCapacity: state.participant.groupCapacity ?? undefined,
          promoCouponCode: promo?.code || undefined,
        } as any,
      });
      return res as { orderId: string; checkoutUrl?: string; checkoutMode: string };
    },
    onSuccess: (res) => {
      if (res.checkoutMode === "pro" && res.checkoutUrl) {
        toast.success("Redirecionando para o pagamento seguro…");
        window.location.assign(res.checkoutUrl);
      } else {
        setOrderId(res.orderId);
      }
    },
    onError: (err: unknown) => {
      const app = toAppError(err);
      toast.error("Erro no checkout", { description: app.userMessage });
    },
  });


  // 1. Criar pedido assim que entrar na página ou mudar cupom
  const prepareMutation = useMutation({
    mutationFn: async () => {
      if (!state.modality || !state.participant) throw new Error("Dados incompletos.");
      const res = await prepareOrderFn({
        data: {
          productSlug: state.modality.productSlug,
          quantity: state.participant.quantity,
          customerEmail: state.participant.email,
          customerName: state.participant.name,
          customerPhone: state.participant.whatsapp || undefined,
          customerDocument: state.participant.cpf || undefined,
          participantId: state.participant.participantId,
          reservationType: state.modality.kind,
          gatewayId: state.gatewayId,
          groupCouponCode: state.participant.groupCouponCode || undefined,
          isGroupHolder: state.participant.isGroupHolder ?? undefined,
          groupCapacity: state.participant.groupCapacity ?? undefined,
          promoCouponCode: promo?.code || undefined,
        } as any,
      });
      return res.orderId;
    },
    onSuccess: (id) => setOrderId(id),
  });




  const applyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    setPromoError(null);
    try {
      const res = await validatePromoFn({
        data: {
          code: promoInput.trim(),
          productSlug: state.modality?.productSlug,
          amountCents: total,
        },
      });
      if (!res.valid) {
        setPromoError(t("reservation.couponInvalid"));
        setPromo(null);
      } else {
        setPromo({ code: res.code ?? promoInput.trim().toUpperCase(), discountCents: res.discountCents });
        setOrderId(null); // Força recriar pedido com desconto
      }
    } catch (e: any) {
      setPromoError(e.message);
    } finally {
      setPromoLoading(false);
    }
  };

  if (!state.modality || !state.participant) return null;

  return (
    <ReservationShell
      step="checkout"
      title="Confirme e pague"
      subtitle="Escolha o método e conclua o pagamento diretamente aqui."
      aside={<OrderSummary modality={state.modality} quantity={state.participant.quantity} />}
    >
      <div className="space-y-5">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Participante
          </h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Nome</dt>
              <dd className="font-medium">{state.participant.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">E-mail</dt>
              <dd className="font-medium break-all">{state.participant.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Modalidade</dt>
              <dd className="font-medium">{state.modality.name}</dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Método de pagamento
          </h2>
          <PaymentMethodPicker
            method={method}
            onChange={setMethod}
            pixCents={breakdown.pixCents}
            cardCents={breakdown.cardCents}
            pixFeePct={fees.pixFeePct}
            installmentsMax={fees.installmentsMax}
            installmentsFreeUpTo={fees.installmentsFreeUpTo}
          />
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Revisão do valor
          </h2>
          <PaymentBreakdown
            method={method}
            baseCents={baseCents}
            cardCents={breakdown.cardCents}
            pixCents={breakdown.pixCents}
            pixFeeCents={breakdown.pixFeeCents}
            pixFeePct={fees.pixFeePct}
            total={total}
            installments={1}
            installmentOptions={breakdown.installments}
            installmentsFreeUpTo={fees.installmentsFreeUpTo}
            installmentsInterestPct={fees.installmentsInterestPct}
          />
          {!state.participant?.groupCouponCode && (
            <div className="mt-4 border-t pt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground inline-flex items-center gap-1.5">
                <Tag className="h-3 w-3" /> {t("reservation.promoCoupon")}
              </p>
              {promo ? (
                <div className="flex items-center justify-between rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
                  <span>{t("reservation.couponApplied", { code: promo.code })}</span>
                  <button type="button" onClick={() => { setPromo(null); setOrderId(null); }}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input placeholder="Código" value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())} />
                  <Button variant="outline" onClick={applyPromo} disabled={promoLoading}>
                    {promoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("common.apply")}
                  </Button>
                </div>
              )}
              {promoError && <p className="text-xs text-destructive">{promoError}</p>}
            </div>
          )}
        </Card>

        {!orderId ? (
          <div className="py-4">
            <Button 
              className="w-full h-12 text-lg font-bold" 
              onClick={() => mutation.mutate()} 
              disabled={mutation.isPending}
            >
              {mutation.isPending ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
              {mutation.isPending ? t("reservation.continueToPayment") : t("reservation.goToPayment")}
            </Button>
          </div>
        ) : (
          <BricksCheckout
            orderId={orderId}
            amountCents={totalAfterPromo}
            method={method}
            customerEmail={state.participant.email}
            customerName={state.participant.name}
            customerPhone={state.participant.whatsapp}
            customerDocument={state.participant.cpf}
          />
        )}


        <Card className="p-5 sm:p-6">
          <ExperienceRules />
        </Card>

        <StepActions backHref="/reservation/terms" onPrimary={() => {}} />
      </div>

    </ReservationShell>
  );
}
