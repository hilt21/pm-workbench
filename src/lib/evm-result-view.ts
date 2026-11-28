import type { runEvm } from '../../schemas/evm.ts';

export type EvmResult = Extract<ReturnType<typeof runEvm>, { ok: true }>;

const labels = [
  ['cv', 'CV 成本偏差', true],
  ['sv', 'SV 进度偏差', true],
  ['cpi', 'CPI 成本绩效指数', false],
  ['spi', 'SPI 进度绩效指数', false],
  ['eac', 'EAC 预测完工成本', true],
  ['actualCostAtCompletion', 'AC 实际成本（完工情形）', true],
] as const;

const warningMessages: Record<string, string> = {
  ZERO_AC: 'AC 为 0，CPI 未定义。',
  ZERO_PV: 'PV 为 0，SPI 未定义。',
  REVIEW_BASELINE: 'PV 为 0 且 EV 大于 0，请核对基准和报告日期。',
  EAC_UNAVAILABLE: '当前 CPI 无法用于预测完工成本。',
};

const decimal = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brief = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });

export function viewEvmResult(outcome: EvmResult) {
  const { metrics, completed, inputs } = outcome;
  const facts = labels
    .filter(([key]) => key !== (completed ? 'eac' : 'actualCostAtCompletion'))
    .map(([key, label, hasUnit]) => {
      const amount = metrics[key];
      const unit = hasUnit ? ` ${inputs.unit}` : '';
      return { key, label, value: amount === null ? '未定义' : `${decimal.format(amount)}${unit}` };
    });
  const difference = metrics.eac === null ? null : metrics.eac - inputs.bac;
  const forecast = difference === null ? '' : difference === 0
    ? '按当前成本效率，预测完工成本与预算相同。'
    : `按当前成本效率，预测完工成本${difference > 0 ? '高于' : '低于'}预算 ${brief.format(Math.abs(difference))} ${inputs.unit}。`;
  return {
    facts,
    forecast,
    assumption: completed
      ? '请根据项目记录核实是否完工，以及最终成本。'
      : '条件性 EAC 假设未来成本效率等于当前 CPI。',
    warnings: outcome.warnings.map(code => warningMessages[code] ?? code),
  };
}
