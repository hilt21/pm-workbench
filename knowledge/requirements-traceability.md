---
id: requirements-traceability
title: "需求追溯（Requirements Traceability）"
kind: method
version: 0.1.0
category: business-analysis
aliases: ["RTM","Requirements traceability","需求追溯矩阵","Traceability matrix"]
lifecycle: ["planning","delivery","monitoring"]
approaches: ["predictive","adaptive","hybrid"]
tool: rtm-builder
reviewStatus: approved
related: ["requirements-classification","requirements-validation","acceptance-criteria","change-control"]
sources:
  - sourceId: iiba-standard
    locator: "§4.4.3 Tracing Requirements and Designs"
  - sourceId: nasa-systems-engineering
    locator: "§6.2 Requirements Management, bidirectional traceability"
---
需求追溯用稳定链接连接业务需要、需求、交付物和验证证据，帮助检查覆盖情况和变更影响。

## 实操

1. 为需求、交付物与测试设置唯一 ID。
2. 记录双方可追溯的链接及版本关系。
3. 查找缺失链接、孤立交付物和受变更影响的验证项。

## 边界

覆盖率表示需求是否有相应链接。测试是否通过还需看实际结果和适用版本。

## 案例

R-07 对应界面说明 D-04 及测试 T-18。修改 R-07 后，更新链接和测试版本，原测试结果标为待复核。
