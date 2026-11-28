# v0.1.0 发布候选验收

候选 PR 基于 Phase 5 已核对提交，向 `main` 提出完整 MVP。合并与正式发布由所有者批准。[发布流程](../docs/RELEASE.md)

| Gate | 结果与可复核证据 |
|---|---|
| G1 内容 | 40 项知识、16 条映射均获批。资料版权与定位按批准的参考用途。PMBOK 第八版的两条映射定位于公开概览。正式包包含项目许可和依赖通知。[逐项审核](PHASE2-REVIEW.md) |
| G2 搜索与路径 | 最终本地固定查询集 20/20 首位。360px 键盘经过三步进入关键路径法。首页可直达工具、Playbooks 和 For Agents。[检索测试](../tests/e2e/knowledge.spec.ts) |
| G3 无障碍 | Chromium 在 360px、1280px 对 9 条代表路由运行 axe-core 4.14.1。修复桌面搜索按钮中可见快捷键提示导致的名称匹配错误。18 次扫描无配置规则违规且无页面级溢出。检查 Tab、跳转链接、可见焦点和浏览器无障碍树。原生 Orca 检查以候选 PR 的专用 CI step 和实际语音日志为准。[浏览器测试](../tests/e2e/release.spec.ts) |
| G4 工具 | 8 个工具进入同一注册表，7 个新增工具共 21 次 Browser/CLI 精确对照，EVM 保留 4 次回归。测试正常、无效与边界输入。[Phase 3](PHASE3.md) |
| G5 Playbook | 三条实际浏览器流程与 CLI 交付物对照，覆盖不完整输入、暂停、刷新、失效、审批和恢复。[Phase 4](PHASE4.md) |
| G6 Agent | OpenCode 1.19.6 和 Pi 0.73.1 各执行三条合成场景。读取实际 Bash 结果，与 CLI 完整 JSON 相同。OpenCode 的受引导执行及模型限制见记录。[Phase 5](PHASE5.md) |
| G7 DX | 隔离检出添加知识文件可生成页面、链接和 API。工具注册探针使用已有引擎，只新增注册、fixture 和方法关联，生成第 9 条浏览器路由及 API、CLI 记录。拼写错误的工具 ID 阻断构建。探针均不属于候选代码。 |
| G8 数据 | 测试不兼容备份、结构错误、过深嵌套、修订冲突、回滚、删除确认和只在本地写入。[数据证据](PHASE4.md) |
| G9 发布工程 | 锁定依赖安装、正式构建、产物检查及子路径访问通过。锁定 npm audit 在本次检查返回 0 条已知漏洞。构建包含浏览器静态资源和合成示例。常见密钥模式扫描无结果。实际演练选用 Phase 1 已通过提交回退。正式部署流程配置完成，等待所有者批准。 |

## 运行与回退证据

- Node 22.23.5，Playwright 1.56.1。11 项原生用例、61 项 Vitest、6 项编译、25 项 Playwright 和 TypeScript 通过。
- CLI 在输入读取或解析失败时返回所请求的工具或 Playbook ID。验收覆盖错误身份及退出码。
- 正式包生成 57 个 HTML 页面、217 个文件、3,559,551 字节。本地部署预览检查深链接、Pagefind JS、静态 API、Skill 文件和 404。
- 用原锁文件重新构建 `becd40b6f14ade889bbeca10912fc8b4094865ef`。静态服务器在同一 `/pm-workbench/` 地址依次服务候选包、Phase 1、候选包。首页与 EVM 路由、API 三轮返回 200。工具数依次为 8、1、8。
- 原创代码 MIT，原创知识 CC BY 4.0，来源材料按引用用途登记。axe-core 采用 MPL-2.0，锁定为仅测试依赖。正式包保留已安装生产依赖随包提供的许可证和 NOTICE。发布前再次核对 CAPM 官方页及 PMI 权利声明。
- 2026-11-28，所有者批准将真人试用列为开发完成后的 UX 验证。当前实际样本数为 0。工程验收和发布就绪使用 G1 至 G9 的证据。试用仍以每类任务至少 3 名试用者为目标。[试用任务与记录要求](../docs/VERIFICATION.md#3-post-development-usability-validation)
- 本地 Unix socket 限制阻止 AT-SPI 完成页面朗读。Ubuntu 24.04 的 Orca 46.1 测试读出浏览器窗口和地址栏。Ubuntu 26.04 的 Orca 51.1 在首次页面朗读中读出了 PERT 的「乐观值」「悲观值」以及工作区的下拉框标签。验收脚本使用表单焦点和 Tab 核对顺序，并通过 Orca 的 Where Am I 命令取得实际语音。通过条件为日志中的「乐观值」「最可能值」「工作区名称」全部匹配。候选 PR 记录确切提交和原生测试结果。

## 复现

```sh
npm ci
npm run test:offline
npm test
npm run test:content
ASTRO_TELEMETRY_DISABLED=1 npm run build
node scripts/verify-release.mjs
npm run typecheck
npx playwright install --only-shell chromium
PMW_REVIEW_PREVIEW=0 npm run test:e2e
npm audit
```

原生读屏复现使用 Ubuntu 26.04、Orca、Firefox 和 Guidepup 0.40.0。工作流在临时目录安装读屏测试工具，使用独立的 Playwright 1.65.1。产品构建依赖保持由仓库锁文件确定。读屏运行只输出合成演示的实际语音记录。[读屏 job](../.github/workflows/phase1-verification.yml) · [Guidepup 兼容矩阵](https://www.guidepup.dev/docs/reference/support-matrix) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
