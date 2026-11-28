---
id: requirements-validation
title: "需求验证（Requirements Validation）"
kind: method
version: 0.1.0
category: business-analysis
aliases: ["Requirements validation","需求确认","需求有效性","需求评审"]
lifecycle: ["planning","delivery"]
approaches: ["predictive","adaptive","hybrid"]
reviewStatus: in_review
related: ["business-need","requirements-traceability","acceptance-criteria"]
sources:
  - sourceId: nasa-systems-engineering
    locator: "§4.2 Technical Requirements Definition, requirements validation"
  - sourceId: iiba-standard
    locator: "Requirements Analysis and Design Definition · Validate Requirements"
---
需求验证检查需求是否反映真实业务目标、使用情境和约束，以及实现它是否值得。

## 实操

1. 回看原始需要、相关角色、假设和边界。
2. 用样例、原型或评审核对需求与需要的联系。
3. 记录冲突、判断和待处理内容，更新影响的追溯关系。

## 边界

语言清楚和能测试的需求仍可能解决错误的问题。方案交付后还需验证相关的产品行为。

## 案例

需求原定允许导出全部记录。访谈确认用户只需追查失败班次，团队将需求缩小到按班次导出并记录新的判断依据。
