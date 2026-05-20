import type { Json } from "@/integrations/supabase/types";
/**
 * Repository — persistência de participantes.
 * Usa o cliente Supabase do navegador (RLS permite INSERT público).
 */
import { supabase } from "@/integrations/supabase/client";
import { onlyDigits } from "@/lib/cpf";
import type { CompanionData, ParticipantData } from "@/types/reservation";

export interface ParticipantRecord {
  id: string;
  full_name: string;
  cpf: string;
  phone: string;
  email: string;
  city: string;
  gender: "m" | "f" | "other";
  reservation_type: string;
  product_id: string | null;
  quantity: number;
  created_at: string;
}

export interface CreateParticipantInput extends ParticipantData {
  productId?: string | null;
}

export async function createParticipant(input: CreateParticipantInput): Promise<ParticipantRecord> {
  const auth = await supabase.auth.getUser();
  const userId = auth.data.user?.id ?? null;

  const companions: CompanionData[] = (input.companions ?? []).map((c) => ({
    name: c.name.trim(),
    cpf: onlyDigits(c.cpf),
    whatsapp: c.whatsapp,
    email: c.email.trim().toLowerCase(),
    gender: c.gender,
    birthdate: c.birthdate?.trim() || undefined,
  }));

  const payload = {
    user_id: userId,
    full_name: input.name.trim(),
    cpf: onlyDigits(input.cpf),
    phone: input.whatsapp,
    email: input.email.trim().toLowerCase(),
    city: input.city.trim(),
    gender: input.gender,
    reservation_type: input.reservationType,
    product_id: input.productId ?? null,
    quantity: input.quantity,
    metadata: { companions: companions as unknown as Json } as Json,
  };

  const { data, error } = await supabase
    .from("participants")
    .insert(payload)
    .select("*")
    .single();

  if (!error && data) return data as ParticipantRecord;

  // Fallback: RLS bloqueou o INSERT — tenta a função SECURITY DEFINER.
  const isRlsError =
    error?.code === "42501" ||
    /row-level security|permission denied/i.test(error?.message ?? "");

  if (!isRlsError) throw error;

  const { data: rpcData, error: rpcError } = await supabase.rpc("register_participant", {
    _full_name: payload.full_name,
    _cpf: payload.cpf,
    _phone: payload.phone,
    _email: payload.email,
    _city: payload.city,
    _gender: payload.gender,
    _reservation_type: payload.reservation_type,
    _product_id: payload.product_id ?? undefined,
    _quantity: payload.quantity,
    _metadata: payload.metadata,
  });

  if (rpcError) throw rpcError;
  return rpcData as unknown as ParticipantRecord;
}