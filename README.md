# PM Workbench

项目管理知识库与实践工作台，面向项目经理、工程师、知识工作者和 AI Agent。独立项目，无 PMI 官方认可或背书。

## Status
Phase 1 已合并。Phase 2 知识平台、Phase 3 交互工具和 Phase 4 Playbooks、Phase 5 Agent 接入已通过各自的验收。[Phase 1](evidence/PHASE1.md) · [Phase 2](evidence/PHASE2.md) · [Phase 3](evidence/PHASE3.md) · [Phase 4](evidence/PHASE4.md) · [Phase 5](evidence/PHASE5.md) · [v0.1.0 发布候选](evidence/PHASE6.md)

Approved: `hilt21/pm-workbench`; Astro + Starlight + Vue + TypeScript; local-first / GitHub Pages; code MIT, original educational content CC BY 4.0 (third-party material excluded); Chinese default with English terminology.

## 本地运行

使用 [`.node-version`](.node-version) 中的 Node 版本。从仓库根目录运行以下命令。

```sh
npm ci
npm run test:offline
npm test
npm run test:content
ASTRO_TELEMETRY_DISABLED=1 npm run build
npm run typecheck
npx playwright install --only-shell chromium
PMW_REVIEW_PREVIEW=0 npm run test:e2e
```

用 `npm run preview` 在本机打开 `/pm-workbench/`。正式构建输出到 `dist/`。未获批知识可使用 `PMW_REVIEW_PREVIEW=1 npm run build` 生成 `dist-review/` 供本地审核。

工具输入默认保留在当前页面。七个新增工具支持手动将输入保存在当前浏览器的 IndexedDB。EVM 页面刷新恢复示例。八个工具都可导出精确结果 JSON。

## CLI 与 Agent

在同一个 checkout 内安装锁定依赖后运行这些命令。

```sh
npm run --silent pmw -- list --json
npm run --silent pmw -- describe evm-calculator --json
npm run --silent pmw -- run evm-calculator --input fixtures/evm-01.json --json
npm run --silent pmw -- validate evm-input --input fixtures/evm-01.json --json
```

使用 `npm run --silent pmw -- describe playbook:project-initiation --json` 查看工作流契约。

各工具的输入和结果 Schema 由 `/pm-workbench/api/v1/tools/<id>.json` 公开。用 `--input -` 从 stdin 读取 JSON。

Agent 可从 `/pm-workbench/for-agents/` 发现三项 Skill。支持 `.agents/skills/` 的客户端从仓库根目录加载 Skill。OpenCode 可用 `opencode debug skill` 检查发现情况，Pi 可运行 `/skill:project-initiation`。若客户端使用其他发现目录或 checkout 禁用了符号链接，安装源仓库的 `skills/<id>/`。用 `npm run --silent pmw -- list skills --json` 获取列表。用 `npm run --silent pmw -- playbook project-initiation --example --json` 运行合成案例。

## 本地工作区

从 Playbooks 选择项目启动、需求与验收或项目健康评审。开始后按步骤保存输入。暂停时会保存当前编辑，重新打开可恢复。完成规则检查后填写审核人和理由，由使用者批准。修改上游步骤会使下游证据待更新。浏览器数据删除、隐私模式及换域名可能影响保存。导出 JSON 备份以便恢复。兼容的 v1 备份导入会创建新工作区。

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
- [Release preparation](docs/RELEASE.md)
- [Agent contract](AGENTS.md)
