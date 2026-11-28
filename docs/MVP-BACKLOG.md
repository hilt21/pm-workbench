# MVP backlog v0.1.0

已批准数量：40 个知识条目、8 个工具、3 个 Playbooks、3 个 Skills。下列 ID 是实施候选清单，分类是站点策展体系，不是 PMI 官方考试覆盖表。逐条核对来源后发布。

## 1. 知识条目（40）

| # | ID | 中文名 | 类别 |
|---:|---|---|---|
| 01 | project-and-value | 项目与价值 | fundamentals |
| 02 | project-lifecycle | 项目生命周期 | fundamentals |
| 03 | project-charter | 项目章程 | fundamentals |
| 04 | business-case | 商业论证 | fundamentals |
| 05 | stakeholder-analysis | 利益相关者分析 | fundamentals |
| 06 | raci | 责任矩阵 | fundamentals |
| 07 | tailoring | 裁剪 | fundamentals |
| 08 | lessons-learned | 经验教训 | fundamentals |
| 09 | scope-baseline | 范围基准 | predictive |
| 10 | work-breakdown-structure | 工作分解结构 | predictive |
| 11 | critical-path-method | 关键路径法 | predictive |
| 12 | pert | 三点估算 | predictive |
| 13 | schedule-baseline | 进度基准 | predictive |
| 14 | cost-baseline | 成本基准 | predictive |
| 15 | earned-value-management | 挣值管理 | predictive |
| 16 | risk-identification | 风险识别 | predictive |
| 17 | qualitative-risk-analysis | 定性风险分析 | predictive |
| 18 | risk-response | 风险应对 | predictive |
| 19 | change-control | 变更控制 | predictive |
| 20 | quality-management | 质量管理 | predictive |
| 21 | agile-principles | 敏捷原则 | agile |
| 22 | scrum | Scrum 框架 | agile |
| 23 | kanban | 看板 | agile |
| 24 | product-backlog | 产品待办事项 | agile |
| 25 | user-story | 用户故事 | agile |
| 26 | sprint-planning | Sprint 计划 | agile |
| 27 | sprint-review | Sprint 评审 | agile |
| 28 | retrospective | 回顾 | agile |
| 29 | velocity | 速率与使用限制 | agile |
| 30 | definition-of-done | 完成定义 | agile |
| 31 | business-need | 业务需求 | business-analysis |
| 32 | root-cause-analysis | 根因分析 | business-analysis |
| 33 | gap-analysis | 差距分析 | business-analysis |
| 34 | requirements-elicitation | 需求获取 | business-analysis |
| 35 | requirements-classification | 需求分类 | business-analysis |
| 36 | moscow | MoSCoW 优先级 | business-analysis |
| 37 | requirements-traceability | 需求追溯 | business-analysis |
| 38 | acceptance-criteria | 验收标准 | business-analysis |
| 39 | requirements-validation | 需求验证 | business-analysis |
| 40 | solution-evaluation | 方案评估 | business-analysis |

跨领域方法允许多标签；主类别只用于统计。MVP 并不覆盖 PMP 全部人员管理、采购及其他领域，后续以实际任务优先扩展。

## 2. 工具（8）

| ID | 输入 | 输出 | 重点边界 |
|---|---|---|---|
| evm-calculator | PV EV AC BAC unit | CPI SPI CV SV EAC | 0 分母、状态日期、预算一致性 |
| critical-path | DAG 节点、工期、FS 依赖 | 最早/最迟时间、总时差、关键任务/路径 | 环、多个关键路径、零工期；MVP 不支持资源平衡和日历 |
| pert-estimation | O M P | (O+4M+P)/6、(P-O)/6 | O<=M<=P；非负；近似模型 |
| risk-matrix | 概率/影响 1..5、定义和风险项 | 排序和矩阵 | 序数评分不等于真实损失概率；相同分数保留差异 |
| stakeholder-matrix | 权力/利益级别、判断理由 | 象限及建议 | 主观评级，人确认 |
| raci-builder | 任务、角色、责任指派 | 矩阵与规则警示 | 缺 A/R，多 A 默认提示而非普遍硬规则 |
| moscow-prioritization | 需求、类别、理由 | 分组清单 | 分类由用户判断，提示过多 Must |
| rtm-builder | requirement、deliverable、test ID 与链接 | 矩阵、缺失链接、覆盖率 | 无需求时比例未定义；覆盖不等于测试通过 |

## 3. Playbooks 与 Skills（各 3）

| Playbook / Skill ID | 步骤及工具 | 交付物 / 审批 |
|---|---|---|
| project-initiation | 业务需求 -> stakeholder-matrix -> 范围/约束 -> tailoring -> 章程 | Project Charter；审批目标和授权假设 |
| requirements-and-acceptance | 获取需求 -> moscow-prioritization -> acceptance criteria -> rtm-builder -> 规则检查 | Requirements Specification + RTM；审批价值和优先级 |
| project-health-review | 核对数据 -> evm-calculator -> risk-matrix -> 分析偏差与风险 -> 行动建议 | EVM Report + Risk Register；审批行动方案 |

Skill 与 Playbook 共享 ID，实体类型区分。Phase 1 的 EVM CLI/Skill 原型作为 project-health-review 的最小能力，不单独计入第四个发布 Skill；后续扩展至完整工作流。CPM、PERT、RACI 可独立使用，不强行纳入三条工作流。

## 4. 开发顺序 / 依赖

| Phase | 实施任务 | 依赖 | Gate |
|---|---|---|---|
| 0 | PRD、ADR、领域契约、治理、清单、验证 | 已批准方向 | 文档审查、开放项可追踪 |
| 1 | EVM 方法、schema、engine、页面、CLI、Skill slice、测试 | Phase 0 | VERIFICATION EVM 检查通过 |
| 2 | 内容编译、地图、搜索、版本映射、40 条审核 | Phase 1 契约 | 新知识无公共 UI 修改；固定搜索集 |
| 3 | 其余 7 工具、注册与保存 | Phase 1 engine | 全部 8 个工具契约、边界测试 |
| 4 | Playbook engine、三条流程、本地工作区 | Phase 2/3 | 状态恢复、审批与 stale 测试 |
| 5 | 完整 3 Skills、索引、CLI 发现与验证 | Phase 2/3/4 | 两类外部 Agent 实测与证据 |
| 6 | 端到端、移动端、版权、依赖、部署 | Phase 1–5 | 发布 Gate、回滚演练 |

P1：更多知识、完整翻译、练习、Markdown/CSV。P2：MCP、同步、协作、AI 教练及外部集成。新增需求进入 backlog，不改变本次基线，除非所有者明确批准变更。
