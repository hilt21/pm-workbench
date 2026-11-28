---
id: acceptance-criteria
title: "验收标准（Acceptance Criteria）"
kind: method
version: 0.1.0
category: business-analysis
aliases: ["Acceptance criteria","验收条件","Given When Then","验收测试"]
lifecycle: ["planning","delivery","monitoring"]
approaches: ["predictive","adaptive","hybrid"]
reviewStatus: in_review
related: ["user-story","definition-of-done","requirements-validation"]
sources:
  - sourceId: pmi-capm-eco-2023
    locator: "Domain 4 Task 6, validate requirements through delivery"
  - sourceId: nasa-systems-engineering
    locator: "§5.3 Product Verification, verification criteria and evidence"
---
验收标准描述在明确条件下可观察的合格结果。应让执行者和接收方能够根据同一证据作出判断。

## 实操

1. 写明对象、适用场景、动作和预期结果。
2. 需要量化时规定阈值、单位、样本和测量方法。
3. 核对异常或边界情形，并确认谁审阅证据。

## 边界

通过已写明的条件仍可能遗漏未覆盖场景。对质量判断另行指定责任人和依据。

## 案例

输入包含缺失的工位号时，系统应在提交前标出错误行并保留其他输入。测试分别覆盖首行、末行和多个错误。
