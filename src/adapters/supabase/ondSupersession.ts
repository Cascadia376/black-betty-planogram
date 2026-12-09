import type { SupabaseClient } from "@supabase/supabase-js";

// Populate only after the isolated v27 staging project has been verified.
const verifiedStagingOrigins = new Set<string>();
export const ondVerificationEnabled = import.meta.env.VITE_OND_VERIFICATION === "1"
  && verifiedStagingOrigins.has(import.meta.env.VITE_SUPABASE_URL);

const manifestHash = "3ca65d6989292f8749e9f7e799f0abc97972bc8ba01a2b26892012a9873e1d8e";
type Ref = { id: string; assignment: string; campaign: string; import: string };
type Group = { survivor: Ref; supersede: Ref[]; cell: (string | number)[]; store: string; sku: string };
type Row = {id: string; buyerOverride?: boolean; campaignDisplayAssignmentId: string;
  ondSupersession?: { operation: string; survivor: string; actor: string }};
type Plan = { campaignDisplayAssignmentProducts: Row[]; campaignReleases: {campaignId:string}[];
  [key:string]: unknown };

// One reviewed operation on the existing buyer connection. Compare-and-swap and
// the snapshot trigger enforce concurrency and record the signed-in editor.
export async function saveOndSupersession(client: SupabaseClient, manifest: ArrayBuffer, rollback = false) {
  if (!ondVerificationEnabled) throw Error("OND verification is disabled for this environment");
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", manifest)),
    byte => byte.toString(16).padStart(2,"0")).join("");
  if (digest !== manifestHash) throw Error("Unexpected OND manifest");
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) throw Error("A signed-in buyer is required");
  const table = client.from("black_betty_planning_snapshot");
  const version = rollback ? 28 : 27;
  const {data, error} = await table.select("planning,version").eq("singleton",true).eq("version",version).single();
  if (error || !data) throw Error("Planning revision changed");
  const planning: Plan = structuredClone(data.planning);
  const rows = new Map(planning.campaignDisplayAssignmentProducts.map(row => [row.id,row]));
  const groups: Group[] = JSON.parse(new TextDecoder().decode(manifest)).groups;
  const references = new Set<string>();
  function collect(value: unknown): void {
    if (typeof value === "string") references.add(value);
    else if (value && typeof value === "object") Object.values(value).forEach(collect);
  }
  for (const [key,value] of Object.entries(planning)) {
    if (key !== "campaignDisplayAssignmentProducts") collect(value);
  }
  for (const group of groups) {
    for (const ref of [group.survivor,...group.supersede]) {
      const row = rows.get(ref.id);
      if (!row || row.buyerOverride || row.campaignDisplayAssignmentId !== ref.assignment ||
          references.has(ref.id) || planning.campaignReleases.some(r => r.campaignId === ref.campaign))
        throw Error("Referenced or changed OND placement: " + ref.id);
      if (rollback) {
        if (row.ondSupersession?.operation !== digest || row.ondSupersession.survivor !== group.survivor.id)
          throw Error("Rollback receipt mismatch");
        delete row.ondSupersession;
      } else {
        if (row.ondSupersession) throw Error("Already superseded");
        row.ondSupersession = {operation:digest,survivor:group.survivor.id,actor:user.id};
      }
    }
  }
  const receipts = planning.ondReconciliationReceipts ?? [];
  if (!Array.isArray(receipts)) throw Error("Invalid reconciliation history");
  planning.ondReconciliationReceipts = [...receipts, {
    operation: digest, action: rollback ? "rollback" : "apply", actor: user.id, baseVersion: version,
    recordedAt: new Date().toISOString()
  }];
  const result = await table.update({planning}).eq("singleton",true).eq("version",version)
    .select("version,updated_by").single();
  if (result.error) throw result.error;
  return result.data;
}
