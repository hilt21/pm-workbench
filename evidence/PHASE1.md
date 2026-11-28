# Phase 1 验收记录

**Gate 未通过。** EVM 方法等待所有者人工审核。实际发布构建受此审核状态约束。

[PR #1](https://github.com/hilt21/pm-workbench/pull/1) 的 [首次 CI](https://github.com/hilt21/pm-workbench/actions/runs/46094043768) 在静态路由生成时遇到 `_zod` 错误。升级 Astro、Starlight 和 Vue，提交锁文件，并用隔离目录运行审核预览。CI 从锁文件安装依赖，日志保留测试结果。远程结果见 [PR Checks](https://github.com/hilt21/pm-workbench/pull/1/checks)。

[第二轮 CI](https://github.com/hilt21/pm-workbench/actions/runs/46097355355) 通过依赖安装、单元测试、内容门槛、预览构建和类型检查。当时的 `ubuntu-latest` 使用 Ubuntu 26.04，Playwright 1.56.1 无法安装 Chromium Headless Shell。工作流固定到该版本支持的 Ubuntu 24.04。

| ID | 状态 | 证据 |
|---|---|---|
| P1-01 | 待人工审核 | EVM 0.1.0 预览 HTML 已构建，显示工具入口、版本和边界。[审核正文与来源定位](../knowledge/earned-value-management.md)。 |
| P1-02 | 通过 | Ajv 以 Draft 2020-12 加载实际生成的 `evm-input.json`。7 个正反例与 Zod 结构校验一致。[测试](../tests/generate.test.mjs)。 |
| P1-03 | 通过 | 13 个 EVM fixture 加 1 个结构契约测试通过。11 个纯引擎用例也通过 Node 原生测试。EVM-08 的完工实际成本是 225，预测 EAC 为 `null`。 |
| P1-04 | 通过 | Chromium 与 CLI 对 EVM-01/04/05/09 输出相同 JSON。CLI 退出码依次为 0、0、0、2。[Playwright 测试](../tests/e2e/evm.spec.ts)。 |
| P1-05 | 通过 | 通过 `/pm-workbench/` 的首页、方法页和工具页。键盘可打开工具、操作表单和展开 JSON。360px 宽度无横向溢出。[截图](phase1-evm-360px.png)。 |
| P1-06 | 尚未通过 | OpenCode 1.19.6 在干净检出发现了 `earned-value-analysis`。Codex CLI 启动遇到只读运行目录，OpenCode 远程端点遇到额度限制。本地 LFM2.5 首次响应未使用工具，未产生可信 CLI 结果。 |
| P1-07 | 通过 | 隔离检出仅新增 `knowledge/synthetic-phase1.md`，生成 `reference/synthetic-phase1/` 并进入 API 索引。 |
| P1-08 | 合成生产包通过 | 42 个输出文件通过路径与内容检查。正式 EVM 构建等待 P1-01。`npm ci` 从锁文件安装，本次 `npm audit --json` 报告 0 条漏洞。 |
| P1-09 | 通过 | 编辑、校验和 JSON 下载未发出 HTTP 请求。URL 无查询字段，浏览器存储未改变。刷新恢复示例。 |

## 复现

环境为 Linux x64、Node 22.23.5、npm 11.19.1、Playwright 1.56.1、Chromium 141.0.7390.37。使用 [README](../README.md) 的本地命令运行测试。构建生成 4 个页面。Starlight 报告缺少自定义 404 和额外 i18n 条目，默认 404 文件仍生成。

首次 CI 在临时生成锁文件后安装依赖成功。本次锁文件固定了 Astro 7.4.13、Starlight 0.43.2、Astro Vue 7.1.6、Vue 3.5.46、Zod 4.6.7、YAML 2.9.1、Vitest 4.1.12 和 Ajv 8.20.0。所有直接依赖来自 npm 官方 registry。Astro、Starlight 和 Vue 提供静态站点及界面，Zod 和 YAML 提供契约与内容解析。Vitest、Ajv、Playwright、TypeScript 和 Node 类型包用于测试及类型检查。锁文件记录版本、完整性和许可证。直接依赖的许可为 MIT、ISC 或 Apache-2.0。完整的静态资产许可与通知审查属于 MVP G9。

在干净检出运行 `npm run build`，确认拒绝 `Unapproved knowledge: earned-value-management` 且没有 `dist/`。在同一检出新增一个具有独立 ID 的合成知识文件，运行预览构建。`git status --short` 只显示该新增知识文件，`dist-review/` 中则生成对应的 HTML 和索引条目。用两个完全合成、使用 `approved` 测试元数据的条目替换该检出的知识输入后，正式构建输出到 `dist/`。检查生成的 HTML、JSON、文本和文件路径，确认无 `in_review`、预览标识、私有目录或源映射。合成测试条目未提交。审核后对真实内容重跑正式构建和清单检查。

EVM-01 的基准结果为 CV `-10`、SV `-20`、CPI `0.8888888888888888`、SPI `0.8`、条件性 EAC `225`。界面以两位小数显示，导出的 JSON 保留完整计算精度。
