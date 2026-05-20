import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { ReservationShell } from "@/components/reservation/ReservationShell";
import { OrderSummary } from "@/components/reservation/OrderSummary";
import { StepActions } from "@/components/reservation/StepActions";
import { Card } from "@/components/ui/card";
import { TermsBlock } from "@/components/reservation/TermsBlock";
import { useReservation } from "@/hooks/use-reservation";
import { useRedirectIfIncomplete } from "@/hooks/use-redirect-if-incomplete";
import { createTermsAcceptance } from "@/repositories/terms.repo";
import { RequireAuth } from "@/components/auth/RequireAuth";

export const Route = createFileRoute("/reservation/terms")({
  head: () => ({
    meta: [
      { title: "Termos e condições — Way Home" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <TermsStep />
    </RequireAuth>
  ),
});

const TERMS_VERSION = "v1.0";

function TermsStep() {
  const navigate = useNavigate();
  const { state, setTerms } = useReservation();

  useRedirectIfIncomplete("terms");

  const [acceptedTerms, setAcceptedTerms] = useState(state.terms?.acceptedTerms ?? false);
  const [acceptedImage, setAcceptedImage] = useState(
    state.terms?.acceptedImageRights ?? false,
  );
  const [scrollReached, setScrollReached] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!state.participant?.participantId) {
        throw new Error(
          "Cadastro do participante não localizado. Refaça a etapa anterior.",
        );
      }
      return createTermsAcceptance({
        participantId: state.participant.participantId,
        acceptedTerms,
        acceptedPrivacy: acceptedTerms,
        acceptedImageRights: acceptedImage,
        termsVersion: TERMS_VERSION,
      });
    },
    onSuccess: () => {
      setTerms({
        acceptedTerms,
        acceptedPrivacy: acceptedTerms,
        acceptedImageRights: acceptedImage,
        acceptedAt: new Date().toISOString(),
        termsVersion: TERMS_VERSION,
      });
      toast.success("Termos aceitos com sucesso", {
        description: "Vamos para a etapa de pagamento.",
      });
      navigate({ to: "/reservation/checkout" });
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error
          ? err.message
          : "Não foi possível registrar seu aceite. Tente novamente.";
      toast.error("Erro ao registrar aceite", { description: msg });
    },
  });

  if (!state.modality || !state.participant) return null;

  const submitting = mutation.isPending;
  const canContinue = scrollReached && acceptedTerms && acceptedImage;

  return (
    <ReservationShell
      step="terms"
      title="Termos e consentimentos"
      subtitle="Leia até o final, aceite os termos e o uso de imagem para continuar."
      aside={<OrderSummary modality={state.modality} quantity={state.participant.quantity} />}
    >
      <Card className="overflow-hidden p-0">
        <TermsBlock
          title="Termos do evento Way Home"
          meta={`Versão ${TERMS_VERSION} · ${state.modality.name}`}
          acceptedTerms={acceptedTerms}
          acceptedImage={acceptedImage}
          onAcceptedTerms={setAcceptedTerms}
          onAcceptedImage={setAcceptedImage}
          onScrollReached={setScrollReached}
        />

        <div className="px-5 pb-5 pt-2 sm:px-6">
          <StepActions
            backHref="/reservation/register"
            primaryLabel={submitting ? "Registrando aceite…" : "Ir para pagamento"}
            onPrimary={() => mutation.mutate()}
            disabled={!canContinue}
            loading={submitting}
          />
        </div>
      </Card>
    </ReservationShell>
  );
}