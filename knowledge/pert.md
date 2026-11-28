---
id: pert
title: "三点估算（PERT Estimation）"
kind: method
version: 0.1.0
category: predictive
aliases: ["PERT","Three-point estimate","三点估计","加权工期"]
lifecycle: ["planning"]
approaches: ["predictive","hybrid"]
tool: pert-estimation
reviewStatus: approved
related: ["critical-path-method","risk-identification"]
sources:
  - sourceId: pmi-estimating
    locator: "3-Point Technique, weighted estimate"
  - sourceId: gao-schedule
    locator: "Best Practice 8, three-point duration estimates"
---
三点估算用乐观值 O、最可能值 M 和悲观值 P 表示同一工作场景的不确定性。传统 PERT 对最可能值给四倍权重。

## 实操

1. 记录每个估算的依据和单位，保证 0 ≤ O ≤ M ≤ P。
2. 用 (O + 4M + P) / 6 求加权估计，用 (P − O) / 6 作为传统近似标准差。
3. 将估计与风险情形一起用于计划，拿到实际数据后修正。

## 边界

近似值依赖三点质量和分布假设。单个估计不能承诺完工日期，多个任务的风险也可能相关。

## 案例

一项预试验估计为 2、4、8 天。加权估算约 4.33 天，传统近似标准差为 1 天。若排期还取决于共用试验台，需要单独评估等待时间。
