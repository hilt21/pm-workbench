---
id: requirements-classification
title: "需求分类（Requirements Classification）"
kind: concept
version: 0.1.0
category: business-analysis
aliases: ["Requirements classification","需求层级","功能需求","非功能需求","过渡需求"]
lifecycle: ["planning","delivery"]
approaches: ["predictive","adaptive","hybrid"]
reviewStatus: approved
related: ["business-need","requirements-elicitation","requirements-traceability"]
sources:
  - sourceId: iiba-standard
    locator: "§4.4.2 Requirement Classification"
---
需求分类区分业务目标、相关方需要、方案应具备的能力和推进过渡所需的临时条件。

## 实操

1. 给需求分配稳定 ID，并识别它关注的对象。
2. 将方案需求进一步区分为功能行为和质量条件。
3. 保留上下层关联，多标签时记录主类型和理由。

## 边界

分类帮助确定责任和验证方法。一个句子若混有多个目的，拆分后通常更易验证。

## 案例

缩短交付周期是业务需求。验收人员需要确认使用的图样版本是相关方需求。提供版本查询是方案功能，95% 查询在两秒内响应是质量条件，迁移旧版本记录是过渡需求。
