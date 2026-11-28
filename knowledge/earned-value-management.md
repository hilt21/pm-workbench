---
id: earned-value-management
title: 挣值管理 (Earned Value Management)
version: 0.1.0
reviewStatus: in_review
tool: evm-calculator
sources:
  - https://www.energy.gov/projectmanagement/earned-value-management
  - https://www.nasa.gov/ocfo/ppc-corner/ppc-glossary/
  - https://www.nasa.gov/ocfo/ppc-corner/evm/tutorial/
---
EVM 使用同一项目范围、基准和报告日期下的计划价值（PV）、挣值（EV）、实际成本（AC）和完工预算（BAC）分析绩效。

## 实操
1. 核对数据使用相同的单位和获批基准。
2. 计算 CV = EV − AC，SV = EV − PV，CPI = EV / AC，SPI = EV / PV。
3. 如未来成本效率保持不变，使用 EAC = BAC / CPI 作为条件性预测。
4. 结合剩余工作、风险和实际进度复核预测。

## 边界
零分母对应未定义指标。SV 是价值偏差，不能直接解释为延迟天数。工具拒绝 PV 或 EV 超过 BAC 的数据以要求用户先核对基准；这是产品约束。若 EV = BAC 且 BAC > 0，工具将 AC 单独标记为完工实际成本，不输出预测 EAC。所有输出都不能验证真实项目基准是否准确。

## 案例
PV=100、EV=80、AC=90、BAC=200：CV=-10、SV=-20、CPI=8/9、SPI=0.8，条件性 EAC=225。

## 来源与审核
上述解释为原创，参考美国能源部 EVM 概览和 NASA PP&C Glossary（EVM、CPI、SPI 条目）及 EVM Tutorial。尚待人工审核；仅用于开发预览，禁止正式发布。
