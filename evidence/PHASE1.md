# Phase 1 验收记录

**Gate 未通过。** EVM 方法等待所有者人工审核。实际发布构建受此审核状态约束。

[PR #1](https://github.com/hilt21/pm-workbench/pull/1) 的 [首次 CI](https://github.com/hilt21/pm-workbench/actions/runs/46094043768) 在静态路由生成时遇到 `_zod` 错误。升级 Astro、Starlight 和 Vue，提交锁文件，并用隔离目录运行审核预览。CI 从锁文件安装依赖，日志保留测试结果。远程结果见 [PR Checks](https://github.com/hilt21/pm-workbench/pull/1/checks)。

[第二轮 CI](https://github.com/hilt21/pm-workbench/actions/runs/46097355355) 通过依赖安装、单元测试、内容门槛、预览构建和类型检查。当时的 `ubuntu-latest` 使用 Ubuntu 26.04，Playwright 1.56.1 无法安装 Chromium Headless Shell。工作流固定到该版本支持的 Ubuntu 24.04。

[第三轮 CI](https://github.com/hilt21/pm-workbench/actions/runs/46097535320) 对提交 `7277ab8` 完成全部自动检查，包含两项 Playwright 测试。CI 使用 Node 22.23.5、npm 10.9.9 和 Chromium 141.0.7390.37，未上传工件。

| ID | 状态 | 证据 |
|---|---|---|
| P1-01 | 待所有者批准 | 根据 PMI 公开资料核对并修订 EVM 0.1.0。预览 HTML 显示工具入口、版本和边界。[审核正文与来源定位](../knowledge/earned-value-management.md)。 |
| P1-02 | 通过 | Ajv 以 Draft 2020-12 加载实际生成的 `evm-input.json`。7 个正反例与 Zod 结构校验一致。[测试](../tests/generate.test.mjs)。 |
| P1-03 | 通过 | 13 个 EVM fixture 加 1 个结构契约测试通过。11 个纯引擎用例也通过 Node 原生测试。EVM-08 的完工实际成本是 225，预测 EAC 为 `null`。 |
| P1-04 | 通过 | Chromium 与 CLI 对 EVM-01/04/05/09 输出相同 JSON。CLI 退出码依次为 0、0、0、2。[Playwright 测试](../tests/e2e/evm.spec.ts)。 |
| P1-05 | 通过 | 通过 `/pm-workbench/` 的首页、方法页和工具页。键盘可打开工具、操作表单和展开 JSON。360px 宽度无横向溢出。[截图](phase1-evm-360px.png)。 |
| P1-06 | 通过 | OpenCode 1.19.6 在干净检出加载该 Skill，并在补充指令后执行 EVM-01。工具退出码为 0，原始 JSON 与独立 CLI 输出逐字一致。模型复述额外添加了两个字段，见执行记录。 |
| P1-07 | 通过 | 隔离检出仅新增 `knowledge/synthetic-phase1.md`，生成 `reference/synthetic-phase1/` 并进入 API 索引。 |
| P1-08 | 合成生产包通过 | 42 个输出文件通过路径与内容检查。正式 EVM 构建等待 P1-01。`npm ci` 从锁文件安装，本次 `npm audit --json` 报告 0 条漏洞。 |
| P1-09 | 通过 | 编辑、校验和 JSON 下载未发出 HTTP 请求。URL 无查询字段，浏览器存储未改变。刷新恢复示例。 |

## 复现

环境为 Linux x64、Node 22.23.5、npm 11.19.1、Playwright 1.56.1、Chromium 141.0.7390.37。使用 [README](../README.md) 的本地命令运行测试。构建生成 4 个页面。Starlight 报告缺少自定义 404 和额外 i18n 条目，默认 404 文件仍生成。

首次 CI 在临时生成锁文件后安装依赖成功。本次锁文件固定了 Astro 7.4.13、Starlight 0.43.2、Astro Vue 7.1.6、Vue 3.5.46、Zod 4.6.7、YAML 2.9.1、Vitest 4.1.12 和 Ajv 8.20.0。所有直接依赖来自 npm 官方 registry。Astro、Starlight 和 Vue 提供静态站点及界面，Zod 和 YAML 提供契约与内容解析。Vitest、Ajv、Playwright、TypeScript 和 Node 类型包用于测试及类型检查。锁文件记录版本、完整性和许可证。直接依赖的许可为 MIT、ISC 或 Apache-2.0。完整的静态资产许可与通知审查属于 MVP G9。

在干净检出运行 `npm run build`，确认拒绝 `Unapproved knowledge: earned-value-management` 且没有 `dist/`。在同一检出新增一个具有独立 ID 的合成知识文件，运行预览构建。`git status --short` 只显示该新增知识文件，`dist-review/` 中则生成对应的 HTML 和索引条目。用两个完全合成、使用 `approved` 测试元数据的条目替换该检出的知识输入后，正式构建输出到 `dist/`。检查生成的 HTML、JSON、文本和文件路径，确认无 `in_review`、预览标识、私有目录或源映射。合成测试条目未提交。审核后对真实内容重跑正式构建和清单检查。

EVM-01 的基准结果为 CV `-10`、SV `-20`、CPI `0.8888888888888888`、SPI `0.8`、条件性 EAC `225`。界面以两位小数显示，导出的 JSON 保留完整计算精度。

## PMI 内容核对

- 2026 年 7 月 PMP 大纲第 10 页中，Domain II Tasks 6、8、9 覆盖财务偏差、进度偏差与项目状态评估。EVM 可用于这些任务。大纲未列出 EVM 公式。Task 10 单独要求项目完工批准。[PMP Examination Content Outline](https://www.pmi.org/-/media/pmi/documents/public/pdf/certifications/new-pmp-examination-content-outline-2026.pdf)
- PMI 公开文章的公式表和完工预测章节支持 CV、SV、CPI、SPI 和以累计 CPI 延续为假设的 BAC/CPI。DOE 指南第 46 页提供交叉验证。正文补充了 CPI 为正的前提、其他 EAC 估算方法，以及实际完工和最终成本的确认条件。[PMI EVM 文章](https://www.pmi.org/blog/earned-value-management) · [DOE G 413.3-10B](https://www.energy.gov/documents/integrated-project-management-using-earned-value-management-system)
- 两份标准仅核对了 PMI 的公开出版页及概览。未取得全文，尚无逐条页码或条文对照。修订稿仍待所有者批准。[PMBOK® Guide 第八版](https://www.pmi.org/standards/pmbok) · [The Standard for Earned Value Management](https://www.pmi.org/standards/earned-value-management)

## Agent 执行记录

OpenCode 1.19.6、llama.cpp b12823、LFM2.5-1.2B-Instruct Q4_K_M。干净检出执行 `npm ci`。模型接入 OpenCode 的本地 OpenAI 兼容 `/v1` endpoint，启用工具调用。使用 `opencode run --format json` 取事件，Shell 仅允许项目 CLI。

| 请求 | 实际工具事件 |
|---|---|
| Load the `earned-value-analysis` project skill by name. Run the documented synthetic EVM fixture. | `skill` 完成。从仓库的 `.agents/skills/earned-value-analysis` 读入指令。模型文字声称执行成功，当轮无 `bash` 调用。 |
| Actually call `bash` to run the exact EVM-01 command from step 2 of the loaded skill. | `bash` 完成。`npm run --silent pmw -- run evm-calculator --input fixtures/evm-01.json --json` 退出码 `0`，与独立 CLI stdout 一致。去除行末换行后的 JSON SHA-256 为 `d6556ff2bbea292bdb97a7da2d0eaa59cbba056c5fa64be18626346ed801bad2`。 |
| Copy the entire JSON from the Bash tool response. | 模型保留全部 CLI 字段与数值，额外加入 `associatedSkill` 和 `source`。结果包以工具事件为准。 |

本轮证明原生发现和本地 CLI 执行。首轮模型误报执行，复述也未逐字段保持 schema。Codex CLI 的启动遇到只读运行目录，OpenCode 远程端点遇到额度限制。Phase 5 将按 G6 验证两种兼容客户端和更多任务。
