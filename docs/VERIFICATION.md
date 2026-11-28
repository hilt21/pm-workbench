# Verification contract | Phase 1 and MVP

Current results and reproduction steps are recorded in [PHASE1.md](../evidence/PHASE1.md), [PHASE2.md](../evidence/PHASE2.md), [PHASE3.md](../evidence/PHASE3.md), [PHASE4.md](../evidence/PHASE4.md), [PHASE5.md](../evidence/PHASE5.md) and [the MVP release candidate](../evidence/PHASE6.md).

## 1. Phase 1 EVM walking skeleton

Goal: one method connects published reference, tool registry, shared engine, browser UI, local CLI, Skill slice and reproducible evidence.

```mermaid
flowchart LR
  I[Fixture JSON] --> S[Shared input contract]
  S --> E[Pure EVM engine]
  E --> U[Vue UI]
  E --> C[CLI JSON]
  U --> T[Contract comparison]
  C --> T
  T --> V[Evidence bundle]
```

Input contract: finite nonnegative numeric pv, ev, ac, bac and nonempty unit. All values refer to same project scope/baseline and reporting date. MVP assumes no authorized baseline exception; pv > bac or ev > bac rejected with explanation to reconcile baseline. Zero accepted. Numeric overflow detected; JSON-safe result required. No coercion of strings in CLI; browser adapter explicitly parses nonempty numeric fields. Missing input and zero distinguished. These are product constraints, not universal EVM standards.

Formulas: CV = EV - AC; SV = EV - PV; CPI = EV / AC if AC > 0; SPI = EV / PV if PV > 0; EAC = BAC / CPI if CPI > 0 and finite. EAC assumes current CPI persists; if project completion is indicated by EV = BAC with valid BAC > 0, show AC as actual cost and distinguish it from model estimate. No assertion that SV translates directly to calendar delay. No EAC recommendation without assumptions.

### Fixture table

| Test ID | PV / EV / AC / BAC | Expected result |
|---|---|---|
| EVM-01 | 100 / 80 / 90 / 200 | CPI 8/9, SPI .8, CV -10, SV -20, EAC 225 |
| EVM-02 | 100 / 100 / 100 / 200 | CPI 1, SPI 1, CV 0, SV 0, EAC 200 |
| EVM-03 | 100 / 120 / 100 / 200 | CPI 1.2, SPI 1.2, CV 20, SV 20, EAC 166.6667 approx |
| EVM-04 | 0 / 0 / 0 / 200 | CPI null, SPI null, CV 0, SV 0, EAC null; no NaN |
| EVM-05 | 100 / 0 / 10 / 200 | CPI 0, SPI 0, CV -10, SV -100, EAC null |
| EVM-06 | 100 / 80 / 0 / 200 | CPI null, SPI .8, CV 80, SV -20, EAC null; warning |
| EVM-07 | 0 / 80 / 90 / 200 | SPI null, CPI 8/9, SV 80; review data |
| EVM-08 | 200 / 200 / 225 / 200 | completed; actual cost 225; CPI 8/9, SPI 1 |
| EVM-09 | 100 / 220 / 90 / 200 | reject: EV exceeds current BAC |
| EVM-10 | -1 / 80 / 90 / 200 | reject: negative input |
| EVM-11 | missing / 80 / 90 / 200 | reject: missing field |
| EVM-12 | 100 / "80" / 90 / 200 | reject: string in JSON input |
| EVM-13 | 1e308 / 1e308 / 1e-308 / 1e308 | reject or return explicit overflow error per contract; never Infinity |

Compare unrounded finite results with absolute/relative tolerance 1e-9; compare nulls and reason codes exactly. EVM-08 includes completion evidence distinct from forecast. No validation of real project baseline accuracy is implied.

### Phase 1 acceptance checklist

| ID | Check | Evidence |
|---|---|---|
| P1-01 | One original EVM method has reviewed source, version, limitation, link to tool | Content review record + generated HTML |
| P1-02 | Zod schema produces machine-readable JSON Schema; positive/negative fixture parity | Schema export + contract test output |
| P1-03 | 13 fixtures run through shared engine; no silent invalid output | Vitest report |
| P1-04 | Browser and CLI produce equivalent result for EVM-01/04/05/09 | Playwright and CLI comparison logs |
| P1-05 | Reference and tool reachable under project base path, keyboard usable, 360px wide | Browser screenshot, E2E report |
| P1-06 | External compatible Agent locates Skill slice and runs EVM-01 via documented CLI without undocumented setup | Client/version, prompt, tool calls, output, checks |
| P1-07 | New synthetic knowledge entry requires no changes to shared components | Diff and build output |
| P1-08 | Public bundle has no private fixtures/drafts; dependencies and build versions locked | Build inventory, dependency review |
| P1-09 | User data stays local, no project values in URL/network; reload behavior documented | Network assertion, storage test |

All checks must pass, or report explicit blocker and get owner acceptance of a revised contract. A blocked Agent-client test is not a pass. Phase 1 is a technical slice, not a complete MVP release.

## 2. MVP release gates

| Gate | Method | Required evidence |
|---|---|---|
| G1 Content | 40 approved items, validated cross-links and mappings, recorded editorial approval | Registry report, review ledger |
| G2 UX search | fixed 20 queries (English/Chinese/acronyms), >=18 top-3 matches; max 3 actions for known destinations | Query list, results, navigation test |
| G3 Accessibility | 360px and desktop, keyboard, visible focus, contrast, screen-reader smoke; WCAG 2.2 AA target | E2E, axe findings, manual notes |
| G4 Tools | 8 registered tools; valid/invalid/boundary fixtures, UI/CLI parity | Unit and contract reports |
| G5 Workflows | 3 complete runs, incomplete input, pause/reload, failed checks, upstream change, approval, export/import | E2E + event traces |
| G6 AX | 3 Skills discovered and exercised in 2 compatible clients with synthetic inputs | Versioned prompts, output/evidence, failure cases |
| G7 DX | content addition and tool registration require bounded edits; invalid references fail build | PR diff, negative build tests |
| G8 Data | malformed import, stale revision, incompatible version, transaction rollback, deletion confirmation | Storage/adapter tests |
| G9 Release | reviewed rights/license, lockfile, base-path deploy test, no secrets, minimal Actions permission, rollback | Release checklist + SHA |

Evidence bundle: release SHA, environment, versions, test ID, fixture ID, expected/actual, pass/fail, logs, screenshots where relevant, unresolved risks and approval. Keep concise and reproducible. Do not retain user data in CI. Automated checks cover structure and calculation. The owner or delegated editorial reviewer signs off on repository content. In Playbook runs the user decides priorities and approves business outputs.

## 3. Post-development usability validation

G1 through G9 define engineering acceptance and release readiness. Conduct the [PRD usability study](PRD.md#7-开发完成后的真人试用) after development, using a candidate or released build and synthetic data. The study target is at least three participants per task category.

| Participant | Task |
|---|---|
| Project manager | Review a synthetic project's cost and schedule performance and export the health review. |
| Engineer | Use Requirements and Acceptance to trace a requirement to an acceptance test. |
| Knowledge worker | Find a method by alias and use its tool to interpret a result from the example. |

Record the build SHA, actual sample size, completion rate and observed failure points per task. Use the findings to prioritize subsequent UX work.
