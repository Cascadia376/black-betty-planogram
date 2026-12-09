import type { SupabaseClient } from "@supabase/supabase-js";

export const ondVerificationEnabled = import.meta.env.VITE_OND_VERIFICATION === "1"
  && globalThis.location?.origin === "https://black-betty-planogram.vercel.app"
  && import.meta.env.VITE_SUPABASE_URL === "https://wobndqnfqtumbyxxtojl.supabase.co";

export async function saveOndSupersession(client: SupabaseClient, expectedVersion: number, chain = false) {
  if (!ondVerificationEnabled) throw Error("Parksville pilot disabled");
  const { error } = await client.rpc(chain ? "black_betty_ond_chain" : "black_betty_parksville_ond_pilot", { expected_version: expectedVersion });
  if (error) throw error;
}
