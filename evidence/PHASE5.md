# Phase 5 Agent 客户端验收

**G6 通过。** 干净检出执行 `npm ci`，使用 Node 22.23.5、OpenCode 1.19.6、Pi 0.73.1 和同一个本地推理模型。正式构建发出 3 个 Skill、Playbook 输入与交付物 Schema、For Agents 页、发现索引和 llms.txt。源码与项目发现路径指向同一份 Skill。旧 EVM 切片仍可从 Phase 1 源路径直接读取。

| Skill | OpenCode 原生发现与 Bash | Pi 原生发现与 Bash | 与直接 CLI 对照 |
|---|---|---|---|
| project-initiation | skill 事件 + Bash 退出 0 | /skill 展开 + Bash 成功 | 完整 JSON 一致，项目章程待审 |
| requirements-and-acceptance | skill 事件 + Bash 退出 0 | /skill 展开 + Bash 成功 | 完整 JSON 一致，需求规格及 RTM 待审 |
| project-health-review | skill 事件 + Bash 退出 0 | /skill 展开 + Bash 成功 | 完整 JSON 一致，挣值报告及风险登记册待审 |

3 个浏览器 Playbook 的交付物此前已和同一 CLI 对照。此次比对仅取客户端工具事件中的 JSON，比较前忽略本地运行时打印在 stderr 的告警。核对发现位置、工具调用 ID、实际命令、退出或失败状态、交付物和 JSON 摘要。OpenCode 在负例中追加了多余参数，CLI 返回退出 2 与 USAGE。Pi 负例进入实际缺失文件分支并返回 INVALID_INPUT。[工具事件摘录](phase5-agent-events.json) · [浏览器/CLI 对照](PHASE4.md)

## 复现

在干净检出使用 `.node-version`、`npm ci` 和 `npm run --silent pmw -- list skills --json`。测试了 llama.cpp b12823 和 LFM2.5-1.2B-Instruct Q4_K_M，模型 SHA-256 为 `b1b3de114215d9507409a662a501a631095a479a419584e8a2ded6304b19b4f5`。两个客户端接入本机 OpenAI 兼容端点，仓库无推理依赖。OpenCode 仅开放 Skill 和测试用项目 CLI，Pi 使用 read 和 bash。

1. 在 OpenCode 执行 `opencode debug skill`，核对三个项目 Skill 的位置。用 `opencode run --format json` 运行请求 “Use the project skill <id>. Load it with the skill tool first.”，确认有相应的加载事件。
2. 将 [合成场景](../fixtures/playbook-examples.json) 中同名键的值写入本机 JSON 文件。在 OpenCode 新会话请求 “Use bash now. Run the project CLI with the supplied synthetic input path and report the observed tool result.”，给出该 Skill 中的命令和实际路径。读取 shell 事件并和独立的 `pmw playbook <id> --example --json` stdout 完整对照。
3. 在 Pi 使用 `pi --offline --mode json --no-session --tools read,bash`，选择已配置的本机模型。输入 “/skill:<id> Run the synthetic smoke test command now using the bash tool. Wait for Bash output, then report the status and document names.”，核对 Skill 展开和工具开始/结束事件。

OpenCode 在首次组合请求中读入 Skill，回复声称已执行，实际没有 Bash 事件。可复现的正例需要单独请求执行并提供合成输入路径。本次证据覆盖发现、工具执行和契约一致性。模型在一次自然语言请求中自行串联的稳定性尚未验证。

60 项 Vitest、11 项 Node 原生、6 项编译、21 项 Playwright 和类型检查通过。正式构建生成 57 个 HTML 页面。CI 运行链接记录在 [PR #5](https://github.com/hilt21/pm-workbench/pull/5)。
