import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { withErrorLogging } from "./server-fn-error";

const MAX_ATTEMPTS = 5;

const emailInput = z.object({ email: z.string().trim().toLowerCase().email().max(255) });

function getLockoutClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    console.warn("[auth-lockout] Supabase público ausente; lockout temporariamente desativado no preview.");
    return null;
  }

  return createClient<Database>(url, key, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function normalizeLockout(row: { locked: boolean | null; attempts_left: number | null; max_attempts: number | null } | null | undefined) {
  return {
    locked: !!row?.locked,
    attemptsLeft: row?.attempts_left ?? MAX_ATTEMPTS,
    max: row?.max_attempts ?? MAX_ATTEMPTS,
  };
}

export const checkLockout = createServerFn({ method: "POST" })
  .inputValidator((data) => emailInput.parse(data))
  .handler(withErrorLogging("auth-lockout.check", async ({ data }) => {
    const supabase = getLockoutClient();
    if (!supabase) return { locked: false, attemptsLeft: MAX_ATTEMPTS, max: MAX_ATTEMPTS };

    const { data: row } = await supabase.rpc("check_auth_lockout", { _email: data.email }).single();
    return normalizeLockout(row);
  }));

export const registerFailedLogin = createServerFn({ method: "POST" })
  .inputValidator((data) => emailInput.parse(data))
  .handler(withErrorLogging("auth-lockout.registerFailed", async ({ data }) => {
    const supabase = getLockoutClient();
    if (!supabase) return { locked: false, attemptsLeft: MAX_ATTEMPTS, max: MAX_ATTEMPTS };

    const { data: row } = await supabase.rpc("register_failed_login", { _email: data.email }).single();
    return normalizeLockout(row);
  }));

export const clearLockout = createServerFn({ method: "POST" })
  .inputValidator((data) => emailInput.parse(data))
  .handler(withErrorLogging("auth-lockout.clear", async ({ data }) => {
    const supabase = getLockoutClient();
    if (!supabase) return { ok: true };

    await supabase.rpc("clear_auth_lockout", { _email: data.email });
    return { ok: true };
  }));
