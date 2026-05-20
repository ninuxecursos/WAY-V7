import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { ReservationShell } from "@/components/reservation/ReservationShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useReservation } from "@/hooks/use-reservation";
import { CheckCircle2, Users, Copy, Share2 } from "lucide-react";
import { getMyGroups } from "@/lib/groups.functions";
import { notifySuccess } from "@/lib/notify";
import { RequireAuth } from "@/components/auth/RequireAuth";

export const Route = createFileRoute("/reservation/success")({
  head: () => ({
    meta: [
      { title: "Reserva confirmada — Way Home" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <SuccessStep />
    </RequireAuth>
  ),
});

function SuccessStep() {
  const { state, reset } = useReservation();
  // Captura no primeiro render se a compra foi modo Galera, antes do reset.
  const [wasGroup] = useState(() => state.modality?.kind === "shared");
  const [isHolder] = useState(() => !!state.participant?.isGroupHolder);

  useEffect(() => {
    const t = window.setTimeout(() => reset(), 800);
    return () => window.clearTimeout(t);
  }, [reset]);

  const fetchMyGroups = useServerFn(getMyGroups);
  const { data } = useQuery({
    queryKey: ["success-my-groups"],
    queryFn: () => fetchMyGroups(),
    enabled: wasGroup && isHolder,
    refetchInterval: (q) => {
      const groups = (q.state.data as any)?.groups ?? [];
      return groups.find((g: any) => g.isHolder) ? false : 3000;
    },
  });
  const holderGroup = (data?.groups ?? []).find((g) => g.isHolder);
  const coupon = holderGroup?.couponCode;
  const shareText = coupon
    ? `Comprei minha hospedagem na Way Home (Tomorrowland Brasil)! Use meu cupom para entrar no MEU quarto: ${coupon}`
    : "";
  const copyCoupon = async () => {
    if (!coupon) return;
    await navigator.clipboard.writeText(coupon);
    notifySuccess("Cupom copiado!");
  };
  const shareWhats = () => {
    if (!coupon) return;
    const url = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <ReservationShell
      step="success"
      title="Reserva enviada com sucesso"
      subtitle="Você receberá os detalhes por e-mail assim que o pagamento for confirmado."
    >
      <Card className="p-8 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand/10 text-brand">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-extrabold">Quase lá!</h2>
          <p className="text-sm text-muted-foreground">
            Em caso de pagamento por boleto ou Pix manual, sua reserva é confirmada
            assim que o gateway nos notifica. Acompanhe pelo seu e-mail e pela sua área de cliente.
          </p>
        </div>
        {wasGroup && isHolder && (
          <div className="rounded-xl border-2 border-brand/40 bg-brand/5 p-5 text-left space-y-3">
            <div className="flex items-center gap-2 text-brand font-semibold">
              <Users className="h-5 w-5" />
              Seu cupom de grupo
            </div>
            <p className="text-sm text-muted-foreground">
              Compartilhe com a sua galera. Quem usar este cupom no checkout entra
              automaticamente no MESMO quarto que você (até o limite escolhido).
            </p>
            {coupon ? (
              <>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-md bg-background border px-3 py-2 font-mono text-lg font-bold tracking-wider text-center">
                    {coupon}
                  </code>
                  <Button size="icon" variant="outline" onClick={copyCoupon} aria-label="Copiar cupom">
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={shareWhats} className="flex-1">
                    <Share2 className="mr-2 h-4 w-4" />
                    Compartilhar no WhatsApp
                  </Button>
                  <Button variant="outline" onClick={copyCoupon} className="flex-1">
                    <Copy className="mr-2 h-4 w-4" />
                    Copiar mensagem
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                Gerando seu cupom… aparecerá aqui em instantes.
              </p>
            )}
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {wasGroup && (
            <Button asChild variant="default">
              <Link to="/conta/grupos">
                <Users className="mr-2 h-4 w-4" />
                {isHolder ? "Ver meu cupom de grupo" : "Ver meu grupo"}
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link to="/conta/pedidos">Ver meus pedidos</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Voltar ao início</Link>
          </Button>
        </div>
      </Card>
    </ReservationShell>
  );
}