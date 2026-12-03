# Black Betty Documentation Index

Start with the two canonical product documents:

- [Product requirements](BLACK_BETTY_PRD.md): what Black Betty is, who it serves, its boundaries, and what must be true.
- [Roadmap](BLACK_BETTY_ROADMAP.md): what happens next, what is gated, and how the future Betty agent fits.

## Implementation references

- [README](../README.md): product overview, supported workflows, architecture, development, and deployment.
- [Data model](DATA_MODEL.md): durable planning, physical references, campaigns, releases, and geometry.
- [Store-display workbook model](STORE_DISPLAY_WORKBOOK_MODEL.md): workbook ownership, source precedence, and interpretation.
- [Campaign product import](campaign-product-import.md): campaign intake and review behavior.
- [Floorplan editing](FLOORPLAN_EDITING.md): editing controls, save recovery, conflicts, and verification.
- [Store manager execution packs](OCTOBER_STORE_EXECUTION_PACK.md): buyer-to-store handoff and pack integrity.
- [Shared OND planning architecture](SHARED_OND_PLANNING_ARCHITECTURE.md): shared OND planning and persistence boundaries.
- [Structured supplier intake](PHASE_3_STRUCTURED_SUPPLIER_INTAKE.md): supplier evidence and review workflow.
- [Ursus integration](URSUS_MAJOR_INTEGRATION.md): integration boundaries and shared identity assumptions.

## Release and safety references

- [Operational release gate](PRODUCTION_GATE.md): current pilot decision and external acceptance checklist.
- [Hardening record](HARDENING_RUN_2026-09-21.md): engineering decisions and verification evidence.
- [Rollback runbook](PRODUCTION_ROLLBACK.md): safe rollback boundaries and post-rollback checks.
- [Physical reference boundary](PHYSICAL_REFERENCE_BOUNDARY.md): canonical layouts versus campaign planning.

## Historical phase references

The Phase 0–3 documents record how the product evolved and preserve useful evidence. They are not independent current roadmaps. When they conflict with the canonical PRD, roadmap, README, or release gate, the current documents take precedence.

## Documentation maintenance rule

- Change the PRD when the intended product outcome, boundary, or acceptance requirement changes.
- Change the roadmap when sequencing, ownership, priorities, or milestones change.
- Change implementation documents when behavior or technical contracts change.
- Change ADRs when a durable architectural decision changes.
- Keep release evidence and operational decisions in the release gate or hardening record.
