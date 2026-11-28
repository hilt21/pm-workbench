# PM Workbench agent development contract

Read README, docs/PRD.md, docs/ARCHITECTURE.md, docs/adr/ADR-001.md and docs/VERIFICATION.md before implementation. The Phase 1 EVM walking skeleton passed its gate and was merged. Follow the phase order in docs/MVP-BACKLOG.md and record evidence for each gate. The owner approves scope changes, major architecture changes, PR merges and formal releases. The owner delegated project development and editorial review to Codex on 2026-11-28. Record the content reviewer, authorization, findings and source locators in repository evidence. Playbook approvals are decisions made by the user running the Playbook.

## Invariants

- Canonical knowledge lives in knowledge/; generated pages and indexes are not manually edited.
- Shared TypeScript engine owns calculation and deterministic semantic rules. UI and CLI do not implement duplicate formulas.
- Use explicit data contracts, stable IDs and versions; keep browser/Node I/O out of core functions.
- Cite primary sources; mark unverified claims and draft content. Never invent sources, approvals, tests, credentials or evidence. No copying protected PMI content or third-party code without license review.
- Validate inputs before use; distinguish absent/zero/undefined; fail clearly; no NaN/Infinity in JSON.
- User project data stays local; no default telemetry, automatic external uploads, networked execution or external writes. Use synthetic fixtures only.
- Model judgments and human approvals are distinct from rule results. Preserve stale/revision semantics and decision rationale.

## Execution and verification

For each change: identify affected requirement/ADR, define smallest testable change, add fixture/test, implement, run tests, inspect diff, record evidence and limitations. Report failed or blocked checks explicitly. Use minimal permissions and avoid publishing without approval. For code dependencies record source, version, license and purpose; no speculative abstractions. Never claim actual execution of tests without logs. Release must satisfy docs/VERIFICATION.md.
