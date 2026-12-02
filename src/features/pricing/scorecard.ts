import { z } from "zod";

const values = z.tuple([z.number(), z.number(), z.number()]);
const weekday = z.object({ mean: values.nullable(), flags: z.array(z.string()) });
const item = z.object({
  store: z.number(), sku: z.string(), name: z.string(), intended: z.number(),
  old: z.number().nullable(), transition: z.number().nullable(), new: z.number().nullable(),
  effective: z.iso.date().nullable(), reason: z.string(),
  weekdays: z.array(weekday).length(7).optional(),
  control: z.object({ store: z.number(), sku: z.string(), error: z.number() }).nullable().optional(),
});
const day = z.object({
  store: z.number(), sku: z.string(), day: z.iso.date(),
  actual: z.tuple([z.number().nullable(), z.number().nullable(), z.number().nullable()]),
  complete: z.boolean(), historical: values.nullable(), model: values.nullable(), flags: z.array(z.string()),
});
export const schema = z.object({
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/), asOf: z.iso.date(),
  spec: z.object({
    version: z.string(), method: z.literal("weekday-gp-volume-control-v1"),
    preStart: z.iso.date(), preEnd: z.iso.date(), upload: z.string(), uploadHash: z.string(),
    stores: z.record(z.string(), z.string()), cohort: z.array(item), offerSource: z.string(),
  }), days: z.array(day),
});
export type Report = z.infer<typeof schema>;
export type Day = z.infer<typeof day>;
export type Basis = "historical" | "model";

export function parseReport(input: unknown): Report {
  const report = schema.parse(input);
  const keys = new Map(report.spec.cohort.map(row => [row.store + "/" + row.sku, row]));
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  if (keys.size !== report.spec.cohort.length) throw new Error("Duplicate cohort member");
  for (const row of report.days) {
    const key = row.store + "/" + row.sku;
    const effective = keys.get(key)?.effective;
    const id = key + "/" + row.day;
    if (!effective || row.day < effective || row.day > report.asOf || seen.has(id))
      throw new Error("Invalid cohort or duplicate SKU/store/day");
    if (row.model && (row.flags.length || row.actual.includes(null) || !keys.get(key)?.control))
      throw new Error("Invalid control-adjusted observation");
    seen.add(id);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const [key, member] of keys) {
    if (!report.spec.stores[member.store]) throw new Error("Unknown store");
    if (!member.effective) continue;
    const expected = Math.max(0, (Date.parse(report.asOf) - Date.parse(member.effective)) / 86400000 + 1);
    if (expected !== (counts.get(key) ?? 0)) throw new Error("Missing daily coverage record");
  }
  return report;
}

export function rollup(rows: Day[], basis: Basis) {
  const actual = [0, 0, 0], baseline = [0, 0, 0];
  const days = new Set<string>();
  let pairs = 0;
  for (const row of rows) {
    const expected = row[basis];
    if (!expected || !row.complete || row.actual.includes(null) || row.flags.includes("Missing or partial sales feed") ||
      row.flags.some(flag => flag.startsWith("Transition day")) || (basis === "model" && row.flags.length)) continue;
    for (let index = 0; index < 3; index++) {
      actual[index] += row.actual[index]!;
      baseline[index] += expected[index];
    }
    days.add(row.store + "/" + row.day);
    pairs++;
  }
  const delta = pairs ? actual[2] - baseline[2] : null;
  return { actual, baseline, delta, pairs, days: days.size,
    pct: delta !== null && baseline[2] > 0 ? delta / baseline[2] : null,
    perDay: delta !== null ? delta / days.size : null };
}
