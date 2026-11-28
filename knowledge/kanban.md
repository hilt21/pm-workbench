---
id: kanban
title: "看板（Kanban）"
kind: method
version: 0.1.0
category: agile
aliases: ["Kanban","看板管理","在制品限制","WIP","flow metrics"]
lifecycle: ["delivery","monitoring"]
approaches: ["adaptive","hybrid"]
reviewStatus: approved
related: ["agile-principles","velocity","retrospective"]
sources:
  - sourceId: kanban-guide
    locator: "Defining and Visualizing a Workflow; Flow Metrics"
---
看板通过可视化工作流、控制在制品和改进流动，使工作的排队、停滞与完成情况可见。

## 实操

1. 定义工作项的开始、结束、状态和流转规则。根据历史数据设定服务水平预期（SLE），写明完成时长和达到该时长的概率。
2. 控制已开始未完成的在制品，优先处理超龄工作和阻塞项。
3. 观察四项流动指标。记录在制品数量、吞吐量（单位时间完成量）、工作项年龄（进行中工作已用时间）和周期时间（已完成工作从开始到结束的时间）。用这些指标复核改进。

## 边界

状态列和卡片提供可视化。流动改进还需要管理在制品、明确规则和根据数据调整。

## 案例

测试状态经常排队。团队暂时降低测试前的在制品上限，比较两周前后周期时间的分布，观察吞吐量是否受影响。
