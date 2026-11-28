# PM Workbench

项目管理知识库与实践工作台，面向项目经理、工程师、知识工作者和 AI Agent。独立项目，无 PMI 官方认可或背书。

## Status
Phase 1 的 9 项验收已通过并合并。Phase 2 知识平台进入内容审核。[Phase 1 验收](evidence/PHASE1.md) · [Phase 2 证据](evidence/PHASE2.md)

Approved: `hilt21/pm-workbench`; Astro + Starlight + Vue + TypeScript; local-first / GitHub Pages; code MIT, original educational content CC BY 4.0 (third-party material excluded); Chinese default with English terminology.

## 本地运行

使用 [`.node-version`](.node-version) 中的 Node 版本。从仓库根目录运行以下命令。

```sh
npm ci
npm run test:offline
npm test
npm run test:content
ASTRO_TELEMETRY_DISABLED=1 PMW_REVIEW_PREVIEW=1 npm run build
npm run typecheck
npx playwright install --only-shell chromium
npm run test:e2e
```

审核预览输出到 `dist-review/`。用 `PMW_REVIEW_PREVIEW=1 npm run preview` 在本机打开 `/pm-workbench/`。正式构建使用 `npm run build`，审核通过后输出到 `dist/`。EVM 输入保留在页面内存中，刷新恢复示例。

使用相同浏览器测试复核正式包。知识目录还有待审条目时，正式构建会显示阻断条目的 ID。

```sh
ASTRO_TELEMETRY_DISABLED=1 PMW_REVIEW_PREVIEW=0 npm run build
PMW_REVIEW_PREVIEW=0 npm run test:e2e
```

## CLI 与 Agent

在同一个 checkout 内安装锁定依赖后运行这些命令。

```sh
npm run --silent pmw -- list --json
npm run --silent pmw -- describe evm-calculator --json
npm run --silent pmw -- run evm-calculator --input fixtures/evm-01.json --json
```

在支持项目 `.agents/skills/` 的客户端中打开仓库根目录。OpenCode 可运行 `opencode debug skill` 检查 `earned-value-analysis` 是否可用。若客户端使用其他发现目录或 checkout 禁用了符号链接，从 [Skill 源目录](skills/earned-value-analysis/SKILL.md) 安装同一目录。Agent 验证使用合成样例，真实项目数据使用本地 CLI。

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
- [Phase 2 evidence](evidence/PHASE2.md)
- [Agent contract](AGENTS.md)
