import { useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Badge, Card, Field, inputClass } from "../../components/ui";
import { rollup, type Basis, type Day, type Report } from "./scorecard";

const currency = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const number = new Intl.NumberFormat("en-CA", { maximumFractionDigits: 2 });
const money = (n: number | null) => n === null ? "—" : currency.format(n);
const signed = (n: number | null) => n !== null && n > 0 ? "+" + money(n) : money(n);
const pct = (n: number | null) => n === null ? "—" : (n * 100).toFixed(1) + "%";
const labels = ["Coverage", "Baseline GP", "Actual GP", "Over / under", "Over / under %", "GP Δ / store-day", "Store-days", "Baseline units", "Actual units", "Baseline net sales", "Actual net sales", "Baseline margin", "Actual margin"];
function metrics(rows: Day[], basis: Basis) {
  const r = rollup(rows, basis);
  const [bu, bn, bg] = r.baseline, [au, an, ag] = r.actual;
  let coverage = r.pairs + (r.pairs === 1 ? " SKU/store-day" : " SKU/store-days");
  if (!r.pairs) {
    if (!rows.length) coverage = "No observations in date range";
    else if (rows.every(row => !row.complete)) coverage = "Sales feed unavailable";
    else if (rows.every(row => row.flags.some(flag => flag.startsWith("Transition day")))) coverage = "Price transition day";
    else if (basis === "model" && rollup(rows, "historical").pairs) coverage = "Weekday history only";
    else coverage = "No paired days · see exclusions";
  }
  return [coverage, money(r.pairs ? bg : null), money(r.pairs ? ag : null), signed(r.delta), r.pct !== null && r.pct > 0 ? "+" + pct(r.pct) : pct(r.pct), signed(r.perDay), r.days,
    r.pairs ? number.format(bu) : "—", r.pairs ? number.format(au) : "—", money(r.pairs ? bn : null), money(r.pairs ? an : null),
    pct(bn > 0 ? bg / bn : null), pct(an > 0 ? ag / an : null)];
}
function Table({ headers, rows }: { headers: string[]; rows: React.ReactNode[][] }) {
  return <div className="overflow-x-auto"><table className="w-full text-left text-sm tabular-nums">
    <thead><tr>{headers.map(h => <th key={h} scope="col" className="whitespace-nowrap border-b px-3 py-2 text-xs text-text-secondary">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td className="border-b px-3 py-2" key={j}>{v}</td>)}</tr>)}</tbody>
  </table>{!rows.length && <p className="p-3 text-sm">No observations in this selection.</p>}</div>;
}

function Disclosure({ title, expanded, children }: { title: string; expanded?: boolean; children: () => ReactNode }) {
  const [open, setOpen] = useState(expanded ?? false);
  return <Card><details open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">{title}</summary>
    {open && children()}
  </details></Card>;
}

export function Scorecard({ report }: { report: Report }) {
  const [params, setParams] = useSearchParams();
  const { spec } = report;
  const store = params.get("store") ?? "", sku = params.get("sku") ?? "";
  const start = params.get("from") ?? "", end = params.get("to") ?? "";
  const basis: Basis = params.get("basis") === "model" ? "model" : "historical";
  function url(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key,value] of Object.entries(changes)) { if (value) next.set(key,value); else next.delete(key); }
    return "?" + next;
  }
  function filter(key: string, value: string) {
    setParams(url({ [key]: value }), { flushSync: true, preventScrollReset: true });
  }
  const timed = report.days.filter(r => (!start || r.day >= start) && (!end || r.day <= end));
  const selected = timed.filter(r => (!store || String(r.store) === store) && (!sku || r.sku === sku));
  const member = spec.cohort.filter(r => (!store || String(r.store) === store) && (!sku || r.sku === sku));
  const all = rollup(timed, "model"), hist = rollup(timed, "historical");
  const latest = report.days.filter(r => r.complete && !r.flags.some(f=>f.startsWith("Transition day")))
    .map(r=>r.day).sort().at(-1);
  const verified = spec.cohort.filter(r=>r.effective);
  const items = new Map(spec.cohort.map(r=>[r.sku,r.name]));
  const browse = (name: string, changes: Record<string,string>) => <Link className="font-semibold text-primary underline" to={url(changes)} onClick={event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setParams(url(changes), { flushSync: true, preventScrollReset: true });
  }}>{name}</Link>;
  const comparisons = (title: string, groups: [React.ReactNode,Day[]][]) => <Card><h2 className="mb-2 font-semibold">{title}</h2>
    <Table headers={["Scope",...labels]} rows={groups.map(([name,rows])=>[name,...metrics(rows,basis)])}/></Card>;
  const stores = [...new Set(selected.map(r=>r.store))], skus = [...new Set(selected.map(r=>r.sku))];
  return <>
    <Card><div className="flex flex-wrap items-center gap-3"><h2 className="text-lg font-semibold">All changed SKUs · all participating stores</h2><Badge>{spec.version}</Badge></div>
      {all.pairs < hist.pairs && <p className="mt-2 text-sm font-medium">Control coverage is insufficient for a full-group profit estimate.</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div><p className="text-xs text-text-secondary">GP vs weekday history · all covered changes</p><strong className="text-2xl">{signed(hist.delta)}</strong></div>
        <div><p className="text-xs text-text-secondary">Complete store-days with weekday history</p><strong className="text-2xl">{hist.days}</strong></div>
        <div><p className="text-xs text-text-secondary">Estimated incremental GP · matched subset</p><strong className="text-2xl">{signed(all.delta)}</strong></div>
        <div><p className="text-xs text-text-secondary">Latest complete day</p><strong className="text-xl">{latest ?? "Unavailable"}</strong></div>
      </div><p className="mt-3 text-sm">{all.pairs ? `Matched controls cover ${all.pairs} SKU/store-days across ${all.days} store-days. This estimate applies only to that coverage.` : "No clean matched-control days in this period."} Weekday history covers {hist.pairs} SKU/store-days across {hist.days} distinct store-days. Basket-level loyalty effects are unallocated. Guests switching into or out of this group can change chain-wide GP.</p>
      <Table headers={["Group comparison",...labels]} rows={[["Weekday history",...metrics(timed,"historical")],["Matched controls",...metrics(timed,"model")]]} /></Card>
    <Card><div className="grid gap-3 lg:grid-cols-5">
      <Field label="Comparison"><select aria-label="Comparison" className={inputClass} value={basis} onChange={e=>filter("basis", e.target.value)}><option value="historical">Weekday history</option><option value="model">Matched controls</option></select></Field>
      <Field label="Store"><select aria-label="Store" className={inputClass} value={store} onChange={e=>filter("store", e.target.value)}><option value="">All stores</option>{Object.entries(spec.stores).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field>
      <Field label="SKU"><select aria-label="SKU" className={inputClass} value={sku} onChange={e=>filter("sku", e.target.value)}><option value="">All SKUs</option>{[...items].map(([id,name])=><option key={id} value={id}>{name} · {id}</option>)}</select></Field>
      <Field label="From"><input className={inputClass} type="date" max={end || report.asOf} value={start} onChange={e=>filter("from", e.target.value)}/></Field>
      <Field label="Through"><input className={inputClass} type="date" min={start} max={report.asOf} value={end} onChange={e=>filter("to", e.target.value)}/></Field>
    </div><p className="mt-2 text-xs text-text-muted">Dates default to each store’s first observed price change through {report.asOf}. {browse("Reset filters",{store:"",sku:"",from:"",to:"",basis:""})}</p></Card>
    {comparisons("Selected result",[[[spec.stores[store] ?? "All stores", items.get(sku) ?? "All changed SKUs"].join(" · "),selected]])}
    {!store && comparisons("By store",stores.map(id=>[browse(spec.stores[id],{store:String(id)}),selected.filter(r=>r.store===id)]))}
    {!sku && comparisons("By SKU",skus.map(id=>[browse(items.get(id)+" · "+id,{sku:id}),selected.filter(r=>r.sku===id)]))}
    {comparisons("Daily trend", [...new Set(selected.map(r=>r.day))].sort().map(d=>[d,selected.filter(r=>r.day===d)]))}
    <Disclosure key={"applied"+store+sku} expanded={!!sku && !!store} title={`Applied changes and control assignments · ${member.filter(r=>r.effective).length}`}>{() =>
      <Table headers={["Store","SKU","Product","Old","New","First observed","Frozen control"]} rows={member.filter(r=>r.effective).map(r=>[spec.stores[r.store],browse(r.sku,{store:String(r.store),sku:r.sku}),r.name,money(r.old),money(r.new),r.effective,r.control ? spec.stores[r.control.store]+" · "+r.control.sku+" · weekly fit error "+r.control.error : "Historical comparison only"])}/>}</Disclosure>
    <Disclosure title={`Unverified or unchanged · ${member.filter(r=>!r.effective).length}`}>{() =>
      <Table headers={["Store","SKU","Target","Nov 29","Nov 30","Dec 1","Reason"]} rows={member.filter(r=>!r.effective).map(r=>[spec.stores[r.store],r.sku,money(r.intended),money(r.old),money(r.transition),money(r.new),r.reason])}/>}</Disclosure>
    <Disclosure key={"observations"+store+sku} expanded={!!sku && !!store} title={`Daily observations and exclusions · ${selected.filter(r=>r.flags.length).length} flagged`}>{() =>
      <Table headers={["Date","Store","SKU","Units","Net sales","Observed GP","Coverage"]} rows={selected.map(r=>[r.day,spec.stores[r.store],browse(r.sku,{store:String(r.store),sku:r.sku}),r.actual[0] ?? "—",money(r.actual[1]),money(r.actual[2]),r.flags.join(" · ") || "Matched control"])}/>}</Disclosure>
    <Card><h2 className="font-semibold">Baseline and coverage</h2><p className="mt-2 text-sm">{spec.preStart} through {spec.preEnd} · {verified.length} verified SKU/store changes from {spec.cohort.length} intended SKU/store checks. Each weekday uses four matching observations. A missing feed leaves the comparison blank. An absent SKU on a validated complete feed contributes zero.</p>
    <p className="mt-2 text-sm">Controls use pre-change weekly volume patterns, preferring the same SKU at another store. Fallback SKUs share a store, category and selling pack. The pre-period shortlist uses prices within 25% and volumes within a factor of two. Both series need sales in all four weeks, at least 16 units and normalized weekly volume error ≤ 0.35. Zero control sales or a weekday mean below one unit makes the daily estimate unavailable. Expected units, net sales and GP scale by control units divided by its four-week weekday mean. Transition days and flagged comparisons are excluded from estimated lift. Historical results can include promotions and stockouts.</p>
    <p className="mt-2 text-sm">GP uses Stellar Subtotal less Total Cost for the same net selling units. Tax and deposit columns are separate. Percentages and margins use summed dollars. Each eligible store and date counts once.</p>
    <p className="mt-2 text-xs text-text-muted break-words">{spec.upload} · {spec.offerSource} · {spec.method} · Freeze {report.fingerprint}</p></Card>
  </>;
}
