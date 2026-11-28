# Phase 2 知识平台验收记录

**内容、检索与新增知识 Gate 通过。** Phase 2 基于已合并的 Phase 1 `becd40b`。所有者批准 EVM 0.1.0，Codex 经所有者委托完成其余 39 项知识和 16 条映射的编辑审核。[Phase 1 PR](https://github.com/hilt21/pm-workbench/pull/1) · [编辑审核记录](PHASE2-REVIEW.md)

| 检查 | 结果与证据 |
|---|---|
| G1 内容 | 40 个获批 ID 与 [MVP backlog](../docs/MVP-BACKLOG.md) 一致。16 条获批映射包括 PMP 2026 版 6 条、CAPM 2023 版 8 条与 PMBOK 第八版公开概览 2 条。31 个引用来源采用 reference-only。 |
| G1 正式构建 | Node 22.23.5 构建 44 个 HTML 页面和 40 个方法 JSON。正式索引和方法的 `preview` 为 false，40 个方法和 16 条映射均为 approved。159 个文件合计 2,693,967 字节。目录检查未发现测试、证据、原始知识或 fixture 目录。 |
| G2 搜索 | 20 个固定查询都把预期页排在第 1 位。测试还用键盘完成打开搜索、查询和进入中文方法页。[固定查询](../fixtures/knowledge-search.json) · [浏览器测试](../tests/e2e/knowledge.spec.ts) |
| G2 已知路径 | 360px Chromium 中，打开知识地图、展开预测式方法、进入关键路径页，共 3 步。地图四种视图和移动端页宽检查通过。 |
| G7 新增知识 | 在隔离预览检出只新增一个 `knowledge/synthetic-platform-probe.md`。结果从 44 页变为 45 页，地图、详情和 API 出现新 ID。该合成条目未提交，公共组件未修改。 |
| G7 负例 | 五项编译测试通过。覆盖待审条目拦截、坏链接、未知来源、错误状态、重复 ID、依赖环和映射版次不匹配。[编译测试](../tests/generate.test.mjs) |
| Phase 1 回归 | 11 个 Node 原生用例、13 个 EVM 用例加 1 个结构契约测试通过。全站 5 项 Playwright 通过，含 Browser 和 CLI 对 EVM-01/04/05/09 的一致性检查。TypeScript 通过。 |

在旧的待审提交 `6f06a3d` 上，正式构建已复现拦截。正式索引使用获批内容。CI 使用正式构建和同一套 E2E。CI 运行链接记录在 [PR #2](https://github.com/hilt21/pm-workbench/pull/2)。Phase 1 的独立 Agent 客户端证据见 [PHASE1.md](PHASE1.md)。Phase 2 未修改 EVM 计算、CLI 或 Skill。

## 复现

使用 Node 22.23.5、Playwright 1.56.1 和 Chromium 141.0.7390.37。

```sh
npm ci
npm run test:offline
npm test
npm run test:content
ASTRO_TELEMETRY_DISABLED=1 PMW_REVIEW_PREVIEW=0 npm run build
npm run typecheck
npx playwright install --only-shell chromium
PMW_REVIEW_PREVIEW=0 npm run test:e2e
```

用 `npm run preview` 打开 `/pm-workbench/map/`，核对本地正式构建。在隔离检出使用 `PMW_REVIEW_PREVIEW=1` 测试未获批的合成条目。固定搜索集覆盖术语查询与代表性路径。试用者任务完成率与完整无障碍评估见 MVP 验证门禁。
