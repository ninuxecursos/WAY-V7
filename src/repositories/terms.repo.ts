/**
 * Repository — registro de aceite de termos.
 */
import { supabase } from "@/integrations/supabase/client";

export interface CreateTermsAcceptanceInput {
  participantId: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  acceptedImageRights: boolean;
  termsVersion: string;
}

export interface TermsAcceptanceRecord {
  id: string;
  participant_id: string;
  accepted_terms: boolean;
  accepted_privacy: boolean;
  accepted_image_rights: boolean;
  terms_version: string;
  accepted_at: string;
}

export async function createTermsAcceptance(
  input: CreateTermsAcceptanceInput,
): Promise<TermsAcceptanceRecord> {
  const userAgent =
    typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 500) : null;

  const { data, error } = await supabase.rpc("register_terms_acceptance" as never, {
    _participant_id: input.participantId,
    _accepted_terms: input.acceptedTerms,
    _accepted_privacy: input.acceptedPrivacy,
    _accepted_image_rights: input.acceptedImageRights,
    _terms_version: input.termsVersion,
    _user_agent: userAgent,
  } as never);
  if (error) throw new Error(error.message || "Falha ao registrar aceite.");
  return { id: String(data) } as TermsAcceptanceRecord;
}