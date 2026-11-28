---
id: root-cause-analysis
title: "根因分析（Root Cause Analysis）"
kind: method
version: 0.1.0
category: business-analysis
aliases: ["RCA","Root cause analysis","原因分析","鱼骨图","Five Whys"]
lifecycle: ["planning","monitoring","closure"]
approaches: ["predictive","adaptive","hybrid"]
reviewStatus: in_review
related: ["quality-management","lessons-learned","gap-analysis"]
sources:
  - sourceId: asq-rca
    locator: "Definition of root cause analysis and analysis tools"
---
根因分析查找对问题发生有实质影响的原因，以便选择能减少复发的行动。

## 实操

1. 明确异常何时发生、何时未发生，并保留证据。
2. 用因果图或连续追问提出可检验的原因。
3. 用数据、对照或小试验排除弱解释，再核对纠正措施的效果。

## 边界

系统问题可能有多个共同原因。鱼骨图和追问提供假设，确认仍需要证据。

## 案例

提交失败集中在交接班。对比日志发现网络和客户端版本相同，服务器权限切换时间吻合。改变切换顺序后再复查复发率。
