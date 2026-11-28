---
id: earned-value-management
title: 挣值管理 (Earned Value Management)
kind: method
version: 0.1.0
category: predictive
aliases: ["EVM", "Earned value management", "挣值分析", "CPI", "SPI", "EAC"]
lifecycle: ["monitoring"]
approaches: ["predictive", "hybrid"]
reviewStatus: approved
tool: evm-calculator
sources:
  - sourceId: pmi-evm-standard
    locator: Overview
  - sourceId: pmi-evm-explainer
    locator: EVM formulas and terms; forecasting the final cost
  - sourceId: pmi-earned-schedule
    locator: Variances and forecasting
  - sourceId: doe-evm
    locator: About EVM
  - sourceId: doe-evms-gold-card
    locator: Variances and performance indices
  - sourceId: doe-evms-guide
    locator: Page 46, CPI cumulative method
  - sourceId: nasa-ppc-glossary
    locator: EVM, CPI and SPI entries
  - sourceId: nasa-evm-tutorial
    locator: EVM concepts and application
---
EVM 用计划价值（PV）、挣值（EV）、实际成本（AC）和完工预算（BAC）分析项目绩效。使用截至报告日期的累计 PV、EV 和 AC，并核对它们和 BAC 所对应的项目范围与基准。

## 实操
1. 核对数据使用相同的单位和获批基准。
2. 计算 CV = EV − AC，SV = EV − PV，CPI = EV / AC，SPI = EV / PV。
3. 若预计剩余工作延续当前累计 CPI，且 CPI 大于 0，使用 EAC = BAC / CPI 预测完工总成本。
4. 如果剩余工作的成本效率预计会变化，结合实际进度和风险重新估算剩余成本 ETC，再用 EAC = AC + ETC 复核完工预测。

## 边界
- 分母为零时，相关指标未定义。CPI 未定义或为零时，工具不给出 CPI 法的完工预测。
- SV 用预算价值的单位表达进度偏差。核对实际延误需要查看计划日期和关键路径。
- 工具要求 PV 和 EV 均不超过 BAC。超过时先核对范围、基准和报告日期。这是 PM Workbench 的输入校验规则。
- 当 EV = BAC 且 BAC > 0，累计挣值达到完工预算。工具按完工情形单列截至报告日的 AC，并停止给出条件性 EAC。是否实际完工以及最终成本仍由项目记录确认。

## 案例
PV=100、EV=80、AC=90、BAC=200：CV=-10、SV=-20、CPI=8/9、SPI=0.8，条件性 EAC=225。

## 来源定位
PMI 的 EVM 标准公开概览说明方法的目的。PMI 公开文章 *Earned Value Management: Reading the Numbers* 的术语表和完工预测章节列出核心公式及其假设。PMI Learning Library 的 *The Earned Schedule* 说明常见完工预测假设和用时间衡量进度的区别。DOE EVMS Gold Card 与 DOE G 413.3-10B 第 46 页提供交叉验证，NASA PP&C Glossary 与 EVM Tutorial 补充术语与应用背景。
