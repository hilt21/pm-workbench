# Domain model & contracts v0.1.0

## 1. 核心领域模型

```mermaid
erDiagram
  CONCEPT }o--o{ METHOD : explains
  METHOD }o--o{ TOOL : applies
  METHOD }o--o{ TEMPLATE : produces
  PLAYBOOK }o--o{ METHOD : uses
  PLAYBOOK }o--o{ TOOL : calls
  PLAYBOOK }o--o{ TEMPLATE : produces
  SKILL }o--o{ PLAYBOOK : executes
  SKILL }o--o{ METHOD : applies
  EVIDENCE }o--o{ METHOD : supports
  EVIDENCE }o--o{ CONCEPT : supports
```

| Entity | 必需属性（概念级，待生成 Schema） |
|---|---|
| Concept | id, title, aliases, definition, category, sources, version, review |
| Method | 同上；purpose, applicability, limitations, steps, inputs, outputs, relations, validation |
| Tool | id, version, methodIds, inputSchemaId, outputSchemaId, engineId, examples, warnings |
| Template | id, version, schemaId, instructions, exampleId |
| Playbook | id, version, goal, steps, dependencies, outputTemplateIds, reviewPolicy |
| Skill | id, version, description, methodIds, playbookIds, toolIds, compatibility, path |
| Evidence | id, sourceId, locator, claim, reviewStatus, reviewedAt（知识证据）；或 checkId, result, revision（执行证据） |

辅助数据：Source（文献元数据）、Mapping（标准版本与知识关系）、Workspace、Run、Artifact、Event。辅助数据不另设主要导航。

## 2. 共同契约

稳定 ID 为小写 kebab-case，在同类中唯一；跨实体引用使用 `kind:id`，发布前检查目标存在。知识正文每种语言独立，但使用同一个 ID；译文绑定原文 revision，滞后须提示。`version` 为语义版本；`schemaVersion` 为数据契约版本；`edition` 为外部标准版本。删除已发布 ID 时保留迁移或重定向记录。

Method 元数据最小示例（尚未审核内容，不可发布）：

```yaml
id: earned-value-management
kind: method
version: 1.0.0
category: predictive
title: Earned Value Management
aliases: [EVM, 挣值管理]
approaches: [predictive, hybrid]
relations:
  - {kind: tool, id: evm-calculator, relation: applies}
  - {kind: playbook, id: project-health-review, relation: used-in}
sources:
  - {sourceId: pmi-pmbok-8, locator: pending-verification}
review: {status: draft}
```

映射记录：`standardId, edition, sectionLocator, knowledgeId, relevance, rationale, reviewStatus`。`relevance` 为 direct / related / uncertain；只有审核通过的 direct 和 related 进入正式映射，不宣称官方对应。生命周期视图是站点自定义视图，与 PMI process groups 或项目阶段区分。

## 3. Tool 执行契约

输入为 JSON object，显式单位；核心函数确定性、无网络、无 I/O。结构校验与语义校验分离。结果格式示意：

```json
{
  "toolId": "evm-calculator",
  "toolVersion": "1.0.0",
  "schemaVersion": "1.0.0",
  "inputs": {"pv": 100, "ev": 80, "ac": 90, "bac": 200, "unit": "USD"},
  "metrics": {"cpi": 0.8888888888888888, "spi": 0.8, "cv": -10, "sv": -20, "eac": 225},
  "warnings": [],
  "assumptions": ["future-cost-efficiency-equals-current-cpi"],
  "validation": {"status": "passed", "checks": []}
}
```

结果保留数值精度；UI 显示两位小数，不以四舍五入结果计算。`null` 表示不可定义，配原因码。无效输入返回结构化错误（code, path, message），不生成伪造数值。工具允许用户选择适用假设；EVM MVP 仅实现一种 EAC 模型，明确限制。计算验证只能证明实现符合约定公式。

## 4. 工作区与 Playbook

Workspace：`id, name, schemaVersion, createdAt, updatedAt, revision`。Run：`id, workspaceId, playbookId, playbookVersion, status, revision, stepStates`。Artifact：`id, runId, templateId, schemaVersion, revision, payload, provenance, checks`。Event：`id, runId, revision, eventType, actorType, timestamp, refs`。

Step 定义：`id, title, dependencyIds, inputRefs, outputTemplateId, checkIds, requiresHumanReview`。禁止依赖环。运行中上游内容发生变化，下游输出保留但 stale；旧审批失效。必须重新生成/复核，不能静默删除历史证据。

验证类型：`schema`（字段形状）、`rule`（确定性业务约束）、`judgment`（人类质量判断）。前三者中的 judgment 只能记录用户判断与理由，Agent 可以建议，不能代替审批。`passed`、`failed`、`not_applicable`、`pending_review`、`stale` 为检查状态。未执行检查不能标记通过。

## 5. 数据安全与兼容

导入仅接受版本化 JSON；字段白名单、有限大小和深度；禁止任意路径、代码执行和自动网络访问。未知主版本拒绝并保留原始文件。兼容次版本采用确定性迁移。输出可携带生成器版本、来源和输入 revision，方便复现。JSON Schema 不表达所有跨字段/跨实体规则，使用 engine 执行并测试这些约束。
