---
id: critical-path-method
title: "关键路径法（Critical Path Method）"
kind: method
version: 0.1.0
category: predictive
aliases: ["CPM","Critical path","关键路径","总时差"]
lifecycle: ["planning","monitoring"]
approaches: ["predictive","hybrid"]
tool: critical-path
reviewStatus: approved
related: ["schedule-baseline","pert","work-breakdown-structure"]
sources:
  - sourceId: gao-schedule
    locator: "Best Practices 6 and 7, Critical Path and Total Float"
---
关键路径法根据活动工期和依赖估算最早完工时间，并找出延误会改变该完工时间的活动路径。

## 实操

1. 列出活动、工期与完成后开始的依赖，检查网络是否有环和悬空活动。
2. 正向计算最早开始和完成时间，反向计算最迟时间与总时差。
3. 检查最长路径与总时差，区分并列关键路径和接近关键的路径。

## 边界

简单模型使用同一时间尺度和明确依赖。资源瓶颈、日历和硬日期约束会改变可执行计划与时差。

## 案例

两条并行路径预计分别需要 7 天和 5 天。汇合交付最早在 7 天后，短路径允许 2 天延误。若共用一台设备，还需核对资源是否能并行使用。
