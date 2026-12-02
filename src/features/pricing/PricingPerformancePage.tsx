import { useEffect, useState } from "react";
import { usePlatform } from "../../services/PlatformProvider";
import { Card, PageHeader } from "../../components/ui";
import { parseReport, type Report } from "./scorecard";
import { Scorecard } from "./ScorecardView";

export function PricingPerformancePage() {
  const [local, setLocal] = useState<Report>();
  const [error, setError] = useState("");
  const { authEnabled, loadPricingSnapshot } = usePlatform();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saved, setSaved] = useState<Report>();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let current = true;
    loadPricingSnapshot().then(raw => {
      if (raw && current) setSaved(parseReport(raw));
    }).catch(() => {
      if (current) setLoadFailed(true);
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [loadPricingSnapshot]);
  const report = local ?? saved;
  return <div className="space-y-5">
    <PageHeader eyebrow="Pricing Performance · December 2026" title="Are we making more gross profit than we would have without these price changes, and by how much?" />
    {report ? <Scorecard key={report.fingerprint + report.asOf} report={report} /> :
      <Card>
        {loading ? <p role="status">Loading the December scorecard…</p> :
          loadFailed ? <p role="alert">Black Betty could not load the December scorecard. Refresh to try again.</p> :
          authEnabled ? <p>No December scorecard is available for this account.</p> :
          <p>Open a private report to view a scorecard in this demo.</p>}
      </Card>}
    <details open={!authEnabled && !report && !loading}><summary className="cursor-pointer font-semibold">Open a private scorecard file</summary>
      <label className="mt-2 block text-sm">Report JSON <input type="file" accept=".json,application/json" onChange={async e => {
        const file = e.target.files?.[0]; if (!file) return;
        try { setLocal(parseReport(JSON.parse(await file.text()))); setError(""); }
        catch { setError("The selected file is not a valid pricing scorecard."); }
      }} /></label><p className="text-xs text-text-muted">The file is read in this browser and stays on this device.</p>
      {error && <p role="alert">{error}</p>}</details>

  </div>;
}
