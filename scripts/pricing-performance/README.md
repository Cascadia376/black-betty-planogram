# December pricing measurement

Black Betty serves the read-only scorecard at `/performance/pricing`. The signed-in route reads the most recent as-of date for the frozen December edition from the buyer/admin-only table `black_betty_pricing_scorecards`. Authorized report publishers can insert a frozen report as a new dated row. Browser users have SELECT access only. As an alternative, open a private JSON report locally, or configure `VITE_PRICING_REPORT_BUCKET` for an existing private Supabase bucket whose read policy restricts access to authorized Black Betty buyers and admins. The route downloads `december-2026/scorecard.json` with the signed-in user's session. Keep real reports outside Git and the Vite public directory.

## Freeze and append

Use a read-only PostgreSQL connection through the normal libpq environment and a new private output directory. The extraction uses psql, Python 3 and SELECT statements. A new freeze takes the original Stellar upload and a dated SKU offer index derived from the revised flyer and loyalty offers. The index has this shape:

```json
{"start":"2026-11-02","end":"2026-12-01","source":"Reviewed offer sources and dates","offers":{"123":[{"start":"2026-11-22","end":"2026-12-01","type":"December flyer and loyalty points"}]}}
```

```sh
python extract.py --upload "$UPLOAD" "$PRIVATE_DIR/input-v1"
python scorecard.py "$PRIVATE_DIR/input-v1" "$PRIVATE_DIR/scorecard-v1.json" --upload "$UPLOAD" --version "DEC-2026 v1" --offers "$OFFERS"
python extract.py --previous "$PRIVATE_DIR/scorecard-v1.json" --through 2026-12-02 "$PRIVATE_DIR/input-next"
python scorecard.py "$PRIVATE_DIR/input-next" "$PRIVATE_DIR/scorecard-next.json" --previous "$PRIVATE_DIR/scorecard-v1.json" --through 2026-12-02 --offers "$UPDATED_OFFERS"
```

The artifact contains its as-of date, independent cohort/method fingerprint, upload hash, per-weekday baselines, preselected control IDs and match errors. Refreshes append consecutive dates to the previous artifact. Missing feeds and out-of-range offer coverage produce flags. Correcting prior records or changing the cohort/method requires a named revision and retention of the previous artifact.

## Measurement

The November planning research identified a preliminary reduction list and an objective of monitoring volume and GP. The December upload supplies intended SKU and price. Three consecutive active, unambiguous POS on-hand reports establish the prior price, first reported new business date and December 1 price. An inventory import timestamp can fall on the following morning. The transition business day remains observable and is excluded from both paired comparisons because intraday timing is unknown.

The fixed pre-period comprises four Monday–Sunday weeks, November 2–29. Sales by Product raw Subtotal, Net Sold and Total Cost share a selling-unit basis. Tax and refundable deposits are separate source columns. Compare GP against the raw Gross Profit field within five cents per row. Require one validated product feed, positive loader count, complete staged rows and reconciliation of parsed, staged and loaded SKU counts before filling absent SKUs with zero. The independently reported end-of-day Sales Total must agree with the product report subtotal within one dollar of store-level rounding. A zero-row location does not establish trading activity.

The SKU shortlist uses pre-period category, price and volume. Match selling pack, require price history and clean observations throughout all four pre-weeks, and rank by the RMS difference between weekly unit totals normalized by each series' four-week mean. The same SKU at an unchanged store takes priority. After assignment, a changed or contaminated control invalidates that day. Scale the target's weekday baseline by control actual units divided by control weekday mean. Positive unit movement in the control and at least one expected weekday unit are required. This observational estimate assumes parallel demand trends. Basket discounts, intraday stockouts and substitution can remain unobserved.

Source tables include report ingestion manifests, staged Stellar sales and inventory reports, daily SKU sales, inventory snapshots, stockout events, price history, flyer rows and pricing promotions. The dated offer index supplements the database when the latest flyer has not been ingested. No price-release or label-queue calls are involved.
