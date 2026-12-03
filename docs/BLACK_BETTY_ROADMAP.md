# Black Betty Roadmap

Status: working delivery roadmap
Last reviewed: 2026-12-03
Owner: Jay Jordan

## 1. Roadmap intent

Black Betty has two related tracks:

1. Finish the operational rollout and prove that the core merchandising workflow is safe with real inputs.
2. Define and then build the next strategic capability, including the Betty intelligence layer, only after the core workflow is stable.

The roadmap follows the strategic direction established in the Cascadia operating roadmap: protect current Store Systems and operations handover work through year-end, defer major Planogram software development until the new year, and use a proposed January 25, 2027 scope review to set priorities and capacity. The date is a planning checkpoint, not a committed launch date.

## 2. Current position

| Area | Position | Evidence / source of truth |
| --- | --- | --- |
| Core product | Implemented foundation for campaigns, workbook review, store models, floorplans, releases, supplier intake, and read-only purchasing readiness. | Repository implementation and tests. |
| Release state | Conditional isolated buyer pilot; no unconditional production rollout. | [Production gate](PRODUCTION_GATE.md). |
| Operational handoff | Still requires real-workbook, staging, pilot-store, distribution-owner, and rollback acceptance. | [Production gate](PRODUCTION_GATE.md). |
| Strategic development | Defer major new software work until the new-year scope review. | Cascadia Operations Roadmap and Executive Initiative Plan, 2026-10-23. |
| Betty agent | Future governed analyst capability, not current live production functionality. | [Product requirements](BLACK_BETTY_PRD.md) and Future Astra Assignment Queue. |

## 3. Track A — operational close-out and pilot acceptance

Priority: now / before expanding scope

### A1. Reconcile a representative real workbook

- Select one representative real-store workbook and its source display references.
- Reconcile products, SKUs, cases, placements, store exceptions, and resulting manager pack.
- Record unresolved rows and the decision owner; do not substitute synthetic fixtures.

### A2. Complete the secured two-user staging scenario

- User A saves a planning change.
- User B observes or reloads it.
- A stale save is rejected without losing acknowledged work.
- Confirm the staging identity, Supabase access, Ursus CORS, and store mappings.

### A3. Approve the manager handoff

- Have a buyer and pilot-store manager review the generated pack for legibility and physical accuracy.
- Confirm how approved packs are distributed and how superseded packs are withdrawn.
- Decide where approved PDFs or other mutable map assets are retained.

### A4. Name the operating decision

- Record the accepted pilot scope, named owner, rollback decision, and remaining limitations.
- Keep the product in staging or pilot if any applicable gate is incomplete.

## 4. Track B — January scope review

Proposed checkpoint: 2027-01-25

The review should decide, in order:

1. Which business problem Black Betty will solve next.
2. Whether the next investment is core workflow hardening, store execution handoff, supplier intake, or the agent layer.
3. Which users and decisions are in scope and which remain human-only.
4. What capacity, data contracts, permissions, and owner are available.
5. What measurable outcome would justify development and a launch date.

The review should produce a short approved scope, success measures, owner, dependencies, and a target decision date. It should not automatically authorize a build.

## 5. Track C — core workflow hardening

Priority: evidence-driven after pilot acceptance

The future engineering queue calls out floorplan editing, drag/drop, persistence, upload safeguards, manager outputs, tests, permissions, and documentation. Much of that foundation is already implemented in this repository. The next work should audit real-repo behaviour and close evidenced gaps rather than restart completed phases.

Candidate work:

- complete the secured two-user and real-workbook acceptance evidence;
- add explicit final Product Master refresh and resolution workflows;
- improve released image/reference retention where approved PDFs are not retained;
- consider finer-grained concurrency or audit history only if pilot evidence justifies it;
- define manager authorization, delivery, acknowledgement, and execution measurement as separate capabilities; and
- keep the current production boundaries truthful while those capabilities are incomplete.

## 6. Track D — Betty intelligence layer

Priority: discovery after core workflow stability

Target interaction model:

`Ask -> Diagnose -> Recommend -> Simulate -> Prepare`

The first release should be governed and reviewable:

- retrieve from authoritative Product Master, campaign, floorplan, release, and purchasing-readiness evidence;
- show source evidence, dates, assumptions, confidence, and unresolved data quality issues;
- prepare a proposed plan, pack, or analysis for human review;
- require explicit approval before any pricing, purchasing, merchandising, or compliance action; and
- record the prompt, evidence, recommendation, decision, and resulting version where auditability is required.

The agent must not directly submit orders, write inventory, publish a campaign, move canonical displays, or mark store execution complete.

Discovery prerequisites:

- an agreed first user and first decision;
- authoritative data contracts and freshness rules;
- permission and tenant boundaries;
- an evaluation set covering normal, incomplete, conflicting, and unsafe cases;
- human approval and rollback behaviour; and
- a named owner for ongoing quality and operations.

## 7. Track E — later opportunities

These remain candidates, not commitments:

- structured supplier proposal comparison and intake assistance;
- manager self-service merchandising answers;
- promotional demand and display recommendations;
- execution measurement and store acknowledgement; and
- deeper integration with Ursus Major after the read-only boundary has proven reliable.

## 8. Decision rules

- Do not start the agent layer to compensate for an unstable planning or release workflow.
- Do not infer production readiness from a green synthetic test suite alone.
- Do not add a live mutation without an explicit data owner, permission model, rollback path, and acceptance test.
- Prefer a narrow, reviewable pilot over a broad autonomous rollout.
- Keep historical phase documents as evidence; update this roadmap when the intended sequence changes.
