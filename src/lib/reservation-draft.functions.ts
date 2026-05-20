/**
 * Server functions para persistir o rascunho da reserva por usuário logado.
 * Cada usuário tem 1 rascunho ativo (índice único em user_id).
 * RLS garante isolamento por usuário; usamos o cliente autenticado.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// JSON serializável (compatível com a serialização das server functions).
type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [k: string]: JsonValue };

const stateSchema = z.any() as unknown as z.ZodType<Record<string, JsonValue>>;

export const loadReservationDraft = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("reservation_drafts")
      .select("state, updated_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      // eslint-disable-next-line no-console
      console.error("[reservation-draft] load failed", error);
      return { state: null as JsonValue | null, updatedAt: null as string | null };
    }
    return {
      state: (data?.state ?? null) as JsonValue | null,
      updatedAt: (data?.updated_at ?? null) as string | null,
    };
  });

export const saveReservationDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { state: Record<string, JsonValue> }) =>
    z.object({ state: stateSchema }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("reservation_drafts")
      .upsert(
        {
          user_id: userId,
          state: data.state as unknown as Record<string, unknown>,
          updated_at: new Date().toISOString(),
        } as never,
        { onConflict: "user_id" },
      );
    if (error) {
      // eslint-disable-next-line no-console
      console.error("[reservation-draft] save failed", error);
      throw new Error("Não foi possível salvar o rascunho.");
    }
    return { ok: true };
  });

export const clearReservationDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("reservation_drafts")
      .delete()
      .eq("user_id", userId);
    if (error) {
      // eslint-disable-next-line no-console
      console.error("[reservation-draft] clear failed", error);
    }
    return { ok: true };
  });
