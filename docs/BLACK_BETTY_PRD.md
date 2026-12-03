# Black Betty Product Requirements Document

Status: working product definition
Last reviewed: 2026-12-03
Owner: Jay Jordan
Primary business partner: Jeremy Pott

## 1. Product purpose

Black Betty is Cascadia Liquor's merchandising planning and store-instruction product. It turns approved product and display decisions into durable, reviewable campaign plans, canonical store floorplans, and intelligible manager execution packs.

The product must make merchandising work safer and easier to execute without pretending to be an ordering, supplier-submission, store-compliance, or autonomous decision system.

## 2. Business outcome

Buyers and merchandising operators should be able to:

- plan a campaign once and preserve the buyer's decisions;
- use authoritative Product Master identities and clearly review unresolved rows;
- place displays against real stores and canonical physical display areas;
- produce store-specific quantities, instructions, and released packs;
- reopen and revise plans without silently changing an already released pack; and
- understand what is draft, reviewed, released, blocked, or unknown.

Success is measured by trustworthy manager execution, fewer spreadsheet-repair loops, recoverable changes, and a clear handoff between merchandising planning and purchasing readiness.

## 3. Users and responsibilities

| User | Primary responsibility |
| --- | --- |
| Buyer / Jeremy | Select products, approve supplier opportunities, define campaigns, review quantities and placements, release packs. |
| Merchandising / operations | Maintain physical display references, support store rollout, resolve execution exceptions, and manage the operating handoff. |
| Store manager | Consume an approved store pack and execute the instructions. Manager acknowledgement and compliance entry are not current live capabilities. |
| Administrator / engineer | Maintain data boundaries, permissions, tests, deployment safety, and recovery paths. |

## 4. Product scope

### 4.1 Campaign planning

The product supports a durable campaign lifecycle:

1. Create a named campaign with owner, type, and valid dates.
2. Add products from Product Master, pasted SKUs, or a supported workbook.
3. Define displays, signage, execution notes, minimum facings, and default case quantities.
4. Assign stores and accept or select physical display areas.
5. Review blocking errors, warnings, unresolved products, store allocations, and quantities.
6. Release a versioned store pack for manual distribution.
7. Continue editing the planning copy; publish a new version when changed content is intentionally released.

### 4.2 Product and workbook intake

- Exact normalized SKU matching is the automatic identity rule.
- Product Master remains authoritative for product identity, name, and category.
- Supplier values and original workbook values remain visible as source evidence.
- Blank, compound, unmatched, inactive, pending, and ambiguous products remain reviewable and cannot silently become publishable products.
- Replaying an identical reviewed workbook is a no-op. A changed revision requires explicit review and preserves buyer overrides, exclusions, and placement identities.

### 4.3 Display and floorplan planning

- Display concepts can specify products, signage, notes, facings, and case quantities.
- Store-specific adjustments are separate from campaign defaults.
- Canonical physical display geometry is store-wide, not campaign-owned.
- The current physical layout is the only mode that edits canonical display positions.
- Positions use normalized rectangles with finite-value and bounds validation.
- Drag, resize, touch, keyboard, retry, cancel, undo, and unsaved-navigation recovery must remain safe and observable.
- Overlap warnings are advisory; Black Betty does not claim to perform aisle-clearance or safety certification.

### 4.4 Manager execution packs

- A released pack contains the frozen campaign, products, allocations, instructions, and required normalized geometry for the intended store output.
- Later planning edits must not rewrite an earlier released pack.
- A pack must be legible on screen and in print and must identify draft versus released state.
- Current distribution is manual. Black Betty does not send email, grant manager access, record store acknowledgement, or submit a purchase order.

### 4.5 Purchasing-readiness boundary

Black Betty may make a separately authenticated, read-only purchasing-readiness request to Ursus Major when configured. The request:

- fails closed to Unknown when required evidence is missing or stale;
- does not write inventory;
- does not create, approve, dispatch, or submit an order; and
- does not replace buyer judgement or the final release decision.

## 5. Explicit non-goals

The following are outside the current production capability:

- autonomous pricing, purchasing, merchandising, or compliance decisions;
- direct purchase-order creation or supplier submission from a campaign release;
- automated email or manager notification delivery;
- store acknowledgement, compliance, photo evidence, or execution measurement;
- inventory writes or a second Product Master;
- campaign-owned physical geometry that silently overrides the canonical store layout;
- treating synthetic demo data as production evidence; and
- an AI chat layer presented as live functionality before its data, permissions, evaluation, and approval boundaries are defined.

## 6. Data and ownership boundaries

| Data | Owner / authority | Rule |
| --- | --- | --- |
| Product identity | Product Master | Exact identity is required for automatic matching. |
| Physical store layout | Black Betty physical reference | Store-wide canonical geometry; protected by version checks and explicit recovery. |
| Campaign plan | Black Betty planning document | Working buyer decisions, store allocations, display instructions, and dates. |
| Released manager pack | Black Betty release projection | Frozen output; never rebuilt silently from current draft data. |
| Purchasing readiness | Ursus Major read-only contract | Evidence only; Unknown is safer than an unsupported positive result. |
| Supplier proposal | Supplier submission provenance | Source evidence remains separate from campaign approval. |

## 7. Functional requirements

| ID | Requirement | Acceptance evidence |
| --- | --- | --- |
| FR-01 | Campaigns can be created, reopened, edited, reviewed, and versioned. | Campaign and release tests. |
| FR-02 | Product intake preserves source evidence and blocks unresolved identities from release. | Workbook import and Product Master reconciliation tests. |
| FR-03 | Store allocations and display assignments can be reviewed per store. | Store-model and allocation tests. |
| FR-04 | Canonical display positions save safely and recover from stale, failed, cancelled, and interrupted edits. | Floorplan browser and persistence tests. |
| FR-05 | Replayed imports do not erase later buyer decisions. | Replay, revision, exclusion, and override tests. |
| FR-06 | Released packs remain immutable when the planning copy changes. | Release freeze and no-op publication tests. |
| FR-07 | Unsupported live mutations are hidden or blocked and fail closed. | Shared-mode boundary and authorization tests. |
| FR-08 | Purchasing readiness is read-only, authenticated, freshness-bounded, and explicit about Unknown. | Ursus contract tests. |
| FR-09 | Documentation, rollback, and release evidence are maintained with the product. | Production gate and rollback runbook. |

## 8. Current product state

The repository contains the core standalone merchandising platform: campaign planning, reviewed workbook intake, store and floorplan models, canonical display editing, frozen manager-release projections, supplier-opportunity intake, and a read-only Ursus purchasing-readiness boundary.

The current release gate is a conditional buyer-pilot decision, not an unconditional production approval. The remaining evidence is operational: a secured two-user staging scenario, a representative real-workbook reconciliation, intended identity and mapping checks, pilot-store approval of a real pack, and named ownership for distribution and rollback.

## 9. Future Betty agent direction

The proposed intelligence layer is a governed retail analyst:

`Ask -> Diagnose -> Recommend -> Simulate -> Prepare`

It may assemble evidence, explain tradeoffs, simulate alternatives, and prepare a reviewable action. Humans must approve pricing, purchasing, merchandising, and compliance actions. The agent must not bypass Product Master authority, release controls, purchasing boundaries, or auditability.

The agent is a later scope. It depends on a stable core workflow, reliable source contracts, explicit permissions, representative evaluation cases, and a named operational owner.

## 10. Traceability to implementation docs

This PRD is the product-level source of truth. Detailed behaviour and historical evidence remain in the narrower documents below:

- [Data model](DATA_MODEL.md)
- [Store-display workbook model](STORE_DISPLAY_WORKBOOK_MODEL.md)
- [Floorplan editing and recovery](FLOORPLAN_EDITING.md)
- [Store manager execution packs](OCTOBER_STORE_EXECUTION_PACK.md)
- [Shared OND planning architecture](SHARED_OND_PLANNING_ARCHITECTURE.md)
- [Structured supplier intake](PHASE_3_STRUCTURED_SUPPLIER_INTAKE.md)
- [Operational release gate](PRODUCTION_GATE.md)
- [Rollback runbook](PRODUCTION_ROLLBACK.md)

Implementation documents should describe how the product works. This PRD should change only when the intended product outcome, boundary, or acceptance requirement changes.
