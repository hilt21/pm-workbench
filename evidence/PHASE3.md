# Phase 3 交互工具验收记录

**G4 通过。** 8 个工具由同一注册表连接网页、CLI、知识条目和公开输入/结果 Schema。[已批准基线](PHASE2.md) · [注册表](../tools/registry.ts) · [测试输入](../fixtures/tool-examples.json)

| 工具 | 已复核的计算与边界 |
|---|---|
| EVM | 保留 Phase 1 的 13 条用例与 4 条浏览器/CLI 对照。检查零分母、完工实际成本与预算口径。 |
| 关键路径 | 零工期里程碑、并列关键路径、最早/最迟时间、时差。拒绝环、坏引用、重复 ID 与溢出。 |
| PERT | 加权估计及近似标准差，拒绝错误排序。测试零值及大数下的加权均值。 |
| 风险矩阵 | 保留五级概率和影响定义。按乘积排序，同分保留原顺序及两个评级。测试空表和非法等级。 |
| 利益相关者矩阵 | 权力和利益象限、建议、判断理由。测试空表及缺少理由。 |
| RACI | 行列和多人分配。缺 R、缺 A 或多个 A 给出复核提示。拒绝坏引用和重复指派。 |
| MoSCoW | 四组保留理由。Must 条目超过 60% 时提示核对工作量。测试空表和缺理由。 |
| RTM | 分别显示链接覆盖率、缺失的链接和测试结果。空需求集覆盖率为 null。链接测试失败时覆盖率保持原值。 |

48 项 Vitest、11 项 Node 原生用例、5 项编译用例和 TypeScript 检查通过。正式构建 52 个 HTML 页面。14 项 Playwright 通过，包含每个新增工具 3 类输入共 21 次 Browser/CLI 精确 JSON 对照，以及 Phase 1 和 Phase 2 回归。20 条固定查询均命中首位。360px 检查未发生页面级横向溢出。手动保存、刷新后读取、清除，以及网络请求范围均已检查。[引擎测试](../tests/tools.test.ts) · [端到端测试](../tests/e2e/tools.spec.ts)

实现约定包括 CPM 使用 FS 零时滞且最多显示 128 条路径，结果保留完整关键边及截断标记。MoSCoW 的 60% 仅按条目数提示。新工具保存为同源 IndexedDB 单工具快照，由使用者主动操作，输入默认保留在页面内存。

## 复现

使用 Node 22.23.5、Playwright 1.56.1、Chromium 141.0.7390.37。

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

从首页打开工具目录可进入全部工具。静态 API 的每个工具记录附有合成输入、命令和相对 Schema 链接。CI 运行链接记录在本阶段 PR 中。
