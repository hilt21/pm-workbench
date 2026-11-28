# Content governance v0.1.0

## 1. 来源与版本

参考基线：PMBOK Guide Eighth Edition (2025)、PMP ECO July 2026、当前公开 CAPM ECO（2023 文档；发布前再次确认）。可使用 PMI 其他官方实践指南、方法原始作者资料和公开规范。CAPM/PMP 考试域仅作查询视图，不定义产品范围或学习顺序。外部标准版本独立，更新时新增 mapping revision，不直接覆盖历史映射。

Source Registry 字段：id, publisher, title, edition, publicationDate（未知允许 null）, url, accessedAt, locator, rightsStatus, reviewStatus。rightsStatus: original / reference-only / licensed / pending / prohibited。每个主张关联来源及定位信息；没有定位信息的主张不得标为已验证。使用原始英文来源；如无法访问授权资料，记录证据缺口。

## 2. 内容条目标准

首屏：定义、适用问题、使用条件、行动入口。展开：原理、执行步骤、输入输出、例子、边界及失效模式、验证方法、关联条目、来源、版本与审核。用原创文字、案例和图；术语保留中英别名。内容标记：verified（来源核实）、interpretation（作者解释）、assumption（假设）、unknown（未知）。不因模型输出流畅而标为 verified。

## 3. 审核工作流

```mermaid
flowchart LR
 D[draft] --> R[in_review]
 R -->|需要修订| D
 R -->|来源及权利审核通过| A[approved]
 A --> P[published]
 P -->|来源更新或错误| S[needs_review]
 S --> R
 P -->|淘汰| X[retired]
```

作者或 Agent 提交内容。所有者或其委托的编辑审核者核对事实、方法限制、版本、引用和版权，记录审核身份、授权、日期及逐项结论。所有者于 2026-11-28 将项目的后续开发和编辑审核委托给 Codex。委托审核记录使用 Agent 身份。CI 校验元数据、链接和状态。草稿不进入生产站、静态 API、搜索或 Skill 引用。已发布内容过时则标为复审并从正式推荐及 Skill 索引撤除。必要时保留带警示历史页。发布者审核 release diff 并取得所有者的发布批准。

## 4. 版权和品牌

PMI 官方要求标准材料的复制使用遵循授权流程。采用独立品牌，不用 PMI Logo，不暗示官方认可，不发布 PMI 标准正文、官方考试题、表格/图示复制或实质性改写的替代教材。引用限于必要事实和原创解释，涉及授权则先获许可。对第三方开源内容分别审查代码、文字、素材、依赖许可；未核实前仅链接，不复制。知识许可证与代码许可证待所有者决定，不把 PMI 材料纳入任何开源授权范围。

## 5. 维护规则

建议季度检查标准更新；有错误报告立即复审。来源失效时保留记录、标记缺口，不伪造引文。每个 PR 检查重复 ID、关系、映射版本、必要字段、来源与审核状态；外部链接定期检查，临时网络故障不等同内容失实。翻译更新不改变核心 ID；显示滞后提示，不把未译内容算作已覆盖。
