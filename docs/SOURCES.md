# Source registry and open items

Accessed: 2026-11-28. These are planning references, not verified citations for all 40 individual methods. Actual content review and section locators are required before publication.

| ID | Primary source | Relevance |
|---|---|---|
| pmi-pmbok-8 | [PMBOK Guide](https://www.pmi.org/standards/pmbok) | Edition baseline |
| pmi-pmp-2026 | [New PMP exam](https://www.pmi.org/certifications/project-management-pmp/new-exam) | July 2026 version |
| pmi-pmp-eco-2026 | [PMP ECO July 2026](https://www.pmi.org/-/media/pmi/documents/public/pdf/certifications/new-pmp-examination-content-outline-2026.pdf) | Mapping source, detailed mapping pending |
| pmi-capm | [CAPM certification](https://www.pmi.org/certifications/certified-associate-capm) | Current official reference |
| pmi-capm-eco | [CAPM ECO](https://www.pmi.org/-/media/pmi/documents/public/pdf/certifications/capm20ecofinal.pdf) | Public 2023 outline, confirm active edition before release |
| pmi-permissions | [Permissions](https://www.pmi.org/permissions) / [FAQ](https://www.pmi.org/permissions/faq) | Copyright and branding constraints |
| starlight | [Project structure](https://starlight.astro.build/guides/project-structure/) / [Search](https://starlight.astro.build/guides/site-search/) / [i18n](https://starlight.astro.build/guides/i18n/) | Static documentation architecture |
| astro-vue | [Vue integration](https://docs.astro.build/en/guides/integrations-guide/vue/) | Vue islands |
| astro-pages | [GitHub Pages deploy](https://docs.astro.build/en/guides/deploy/github/) | Deployment and base path |
| pagefind | [Multilingual search](https://pagefind.app/docs/multilingual/) | CJK segmentation support; test mixed language |
| agent-skills | [Specification](https://agentskills.io/specification) | SKILL.md structure, progressive loading |
| json-schema | [Draft 2020-12](https://json-schema.org/draft/2020-12) | Machine-readable structural contract |

## Open-source design references from approved research

- [roadmap.sh](https://github.com/kamranahmedse/developer-roadmap): knowledge navigation and deep links.
- [IT-Tools](https://github.com/CorentinTh/it-tools): registry-driven utilities and isolated tool interfaces.
- [Starlight](https://github.com/withastro/starlight): documentation build, navigation, search.
- [Agent Skills](https://github.com/agentskills/agentskills): standard skill packaging.
- [freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp): feedback-oriented practice.
- [OpenPlan](https://github.com/MNSBaanu/OpenPlan): scheduling and project-control concepts, not a production dependency.

Exact repository activity, license and source-level integration have not been independently re-audited in Phase 0; previous estimates are not a dependency approval. Do not copy third-party code until licensing and maintenance review. No runtime prototype verified yet.

## Decision / open-item register

| ID | Status | Item | Next action |
|---|---|---|---|
| O1 | Owner confirmation needed | GitHub repository name/location and write authorization | Owner supplies or authorizes repo before implementation |
| O2 | Owner confirmation needed | Code and original-content licensing | Decide separately; no PMI materials licensed by project |
| O3 | Working assumption | Simplified Chinese default, bilingual aliases, full translation P1 | Confirm or adjust |
| O4 | Phase 1 verify | Astro/Starlight/Vue/Zod/Node version compatibility, lockfile, JSON Schema parity | Build minimal skeleton and record versions |
| O5 | Phase 2 verify | Pagefind mixed Chinese/English search quality | Fixed query set; alias fallback if needed |
| O6 | Publication blocker | Rights clearance and authoritative method locators | Human review before formal publication |
| O7 | Phase 5 verify | Actual Agent execution environments and compatibility | Test two clients; distinguish capability from model quality |
| O8 | Phase 1 verify | GitHub Pages project base path, CI artifact retention and permissions | Test production-like path and deployment policy |
| O9 | Phase 1 verify | EVM numeric edge cases and completion treatment | Confirm contract and execute fixtures |
| O10 | Phase 4 verify | Local workspace migration and cross-tab behavior | Test transactional writes and stale revisions |

No source access to paid PMI text was assumed. No code generation, repository creation, commit, release or publication took place in this phase.

## Owner decision addendum (2026-11-28)
O1/O2/O3 approved: hilt21/pm-workbench, MIT code, CC BY 4.0 original knowledge, Simplified Chinese first with bilingual terminology. All other open items remain open. EVM draft sources: DOE EVM overview (https://www.energy.gov/projectmanagement/earned-value-management); NASA PP&C Glossary, EVM/CPI/SPI entries (https://www.nasa.gov/ocfo/ppc-corner/ppc-glossary/); NASA EVM Tutorial (https://www.nasa.gov/ocfo/ppc-corner/evm/tutorial/). Human content approval remains pending.
