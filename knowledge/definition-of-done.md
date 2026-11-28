---
id: definition-of-done
title: "完成定义（Definition of Done）"
kind: concept
version: 0.1.0
category: agile
aliases: ["Definition of Done","DoD","完成标准"]
lifecycle: ["planning","delivery","monitoring"]
approaches: ["adaptive","hybrid"]
reviewStatus: in_review
related: ["scrum","acceptance-criteria","quality-management"]
sources:
  - sourceId: scrum-guide
    locator: "Scrum Artifacts · Increment and Commitment: Definition of Done"
---
完成定义是增量达到规定质量时的共同说明，让团队知道什么成果可以算作完成。

## 实操

1. 把产品共用的质量要求写成可检查条件。
2. 用这些条件核对增量，再判断哪些工作已经完成。
3. 多团队共同开发一个产品时，使用一致的完成定义。

## 边界

完成定义适用于增量。某项需求的行为或阈值还需用该项的验收标准描述。

## 案例

所有增量都要求回归测试通过。导出功能另有一条验收标准，错误数据应返回指向问题列的提示。
