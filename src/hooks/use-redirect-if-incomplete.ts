import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";

import { useReservation } from "@/hooks/use-reservation";

type Step = "register" | "terms" | "checkout";

/**
 * Redirects the user back to earlier steps when prerequisites are missing.
 *  - "register": needs modality
 *  - "terms":    needs modality + participant
 *  - "checkout": needs modality + participant + accepted terms
 */
export function useRedirectIfIncomplete(step: Step) {
  const navigate = useNavigate();
  const { state, hydrated } = useReservation();

  useEffect(() => {
    if (!hydrated) return;
    if (!state.modality) {
      navigate({ to: "/reservation", replace: true });
      return;
    }
    if (step === "register") return;
    if (!state.participant) {
      navigate({ to: "/reservation/register", replace: true });
      return;
    }
    if (step === "terms") return;
    if (!state.terms?.acceptedTerms) {
      navigate({ to: "/reservation/terms", replace: true });
    }
  }, [hydrated, state, step, navigate]);
}