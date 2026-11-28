# Phase 2 知识平台验收记录

**技术检查通过，Gate 待人工内容审核。** 基线是已合并 Phase 1 的 `becd40b`。获批的 EVM 正文沿用 Phase 1 版本，有 39 个新增条目和 16 条认证映射等待审核。[Phase 1 PR](https://github.com/hilt21/pm-workbench/pull/1) · [知识源](../knowledge/) · [待审映射](../knowledge/mappings.yaml)

| 范围 | 预览结果 | 人工审核 |
|---|---|---|
| 项目基础 | 8 个条目 | 8 个待审 |
| 预测式方法 | 12 个条目 | EVM 已批准，11 个待审 |
| 敏捷实践 | 10 个条目 | 10 个待审 |
| 业务分析 | 10 个条目 | 10 个待审 |
| 认证映射 | PMP 2026 版 6 条，CAPM 2023 版 8 条，PMBOK 第八版公开概览 2 条 | 16 条待审 |

| 检查 | 结果与证据 |
|---|---|
| G1 内容结构 | 40 个 ID 与 MVP backlog 一致。Zod 校验条目、来源和映射。负例覆盖重复 ID、坏链接、缺失来源、环、版本错误与审核状态。[编译测试](../tests/generate.test.mjs) |
| G2 搜索 | 20 个中文、英文、缩写和混合查询都把预期页排在第 1 位。实际站内搜索用键盘完成打开、查询和进入中文方法页。[固定查询](../fixtures/knowledge-search.json) · [浏览器测试](../tests/e2e/knowledge.spec.ts) |
| G2 已知路径 | 在 360px Chromium 中，从首页打开地图、展开预测式方法、进入关键路径页，共 3 步。地图的知识领域、生命周期、交付方式、认证映射均已检查。 |
| G7 新增知识 | 在隔离检出只新增一个 `knowledge/synthetic-platform-probe.md`。静态预览从 44 页变为 45 页，地图、详情和 API 索引出现新 ID，共 41 个条目。该合成条目未提交。 |
| 正式构建拦截 | 含未审核目录的干净检出执行正式构建，首个阻断为 `Unapproved knowledge: acceptance-criteria`，未生成 `dist/`。合成发布测试确认索引只包含获批的直接或相关映射。 |
| Phase 1 回归 | 13 个 EVM 用例加 1 个结构契约测试通过。11 个 Node 原生用例和既有的两项 EVM 浏览器测试通过。EVM 正文、计算、CLI、Skill 与锁文件和 `main` 基线一致。 |

## 来源与审核

31 个来源记录包含发布方、版次、定位及引用用途。30 个 URL 在运行环境返回 HTTP 200。ISO 原则页经公开索引核对，直接请求返回 HTTP 403。质量条目还关联可访问的 ASQ 参考。来源状态 `reviewed` 表示已核对出处。对知识和认证映射的批准分别由条目的 `reviewStatus` 记录。[来源登记](../knowledge/sources.yaml) · [质量条目](../knowledge/quality-management.md)

审核时检查定义、适用条件、原创案例和来源定位。认证映射还需检查版次和关联理由。两条 PMBOK 第八版映射定位于 PMI 的公开概览。正式构建复核在人工审核完成后进行。

## 复现

使用 Node 22.23.5、Playwright 1.56.1 和 Chromium 141.0.7390.37。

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

通过 `PMW_REVIEW_PREVIEW=1 npm run preview` 打开 `/pm-workbench/map/`。新增试验条目时沿用已登记来源和有效 ID，在隔离检出只改一个 Markdown 文件，再检查生成的参考页、地图链接及 `api/v1/index.json`。搜索测试验证固定术语集与代表性路径，用户试用及完整无障碍评估按 MVP 门禁执行。
