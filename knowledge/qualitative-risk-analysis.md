---
id: qualitative-risk-analysis
title: "定性风险分析（Qualitative Risk Analysis）"
kind: method
version: 0.1.0
category: predictive
aliases: ["Qualitative risk analysis","风险矩阵","概率影响矩阵"]
lifecycle: ["planning","monitoring"]
approaches: ["predictive","hybrid"]
tool: risk-matrix
reviewStatus: approved
related: ["risk-identification","risk-response"]
sources:
  - sourceId: nasa-systems-engineering
    locator: "§6.4.1.2.2–6.4.1.2.3 Risk identification and assessment"
---
定性风险分析按团队认可的量表描述概率与影响，帮助决定先处理哪些风险。

## 实操

1. 定义概率等级、影响等级和适用时间窗口。
2. 按证据为单项风险评级，记录不确定性和依据。
3. 核对高影响及相同评分的项目，人工决定优先级。

## 边界

等级是顺序尺度。矩阵分数不能直接当成概率、预期货币损失或项目批准。

## 案例

风险 A 概率 1、影响 5，风险 B 概率 5、影响 1。即使乘积分相同，团队仍要单独审视 A 的重大后果。
