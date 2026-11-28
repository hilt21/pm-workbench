# PM Workbench

项目管理知识库与实践工作台，面向项目经理、工程师、知识工作者和 AI Agent。独立项目，无 PMI 官方认可或背书。

## Status
Phase 0 approved; Phase 1 EVM source draft, partial verification only. **Do not deploy.**

Approved: `hilt21/pm-workbench`; Astro + Starlight + Vue + TypeScript; local-first / GitHub Pages; code MIT, original educational content CC BY 4.0 (third-party material excluded); Chinese default with English terminology.

## Run (after dependency access is restored)
Node 22.16.0 recommended. Direct versions are proposed, not validated; first run `npm install --package-lock-only`, review resulting versions and licenses, then `npm ci`. Commit the lockfile before CI. If package resolution fails, record and resolve compatibility without changing the approved architecture.

```sh
npm run test:offline
npm test
PMW_REVIEW_PREVIEW=1 npm run build
npx playwright install chromium
npm run test:e2e
PMW_REVIEW_PREVIEW=1 npm run dev
npm run --silent pmw -- list --json
npm run --silent pmw -- run evm-calculator --input fixtures/evm-01.json --json
```

Production build intentionally fails until human content approval. Preview outputs must not be deployed. CLI runs locally. EVM inputs are held in page memory; refresh resets them. No IndexedDB storage until later phases.

## Contracts
- [PRD](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [ADR](docs/adr/ADR-001.md)
- [Domain model](docs/DOMAIN-MODEL.md)
- [Glossary](docs/GLOSSARY.md)
- [Content governance](docs/CONTENT-GOVERNANCE.md)
- [MVP backlog](docs/MVP-BACKLOG.md)
- [Verification](docs/VERIFICATION.md)
- [Sources](docs/SOURCES.md)
- [Phase 1 evidence](evidence/PHASE1.md)
- [Agent contract](AGENTS.md)
