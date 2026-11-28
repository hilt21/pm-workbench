import { fieldLabels, valueLabels } from './tool-fields.ts';

type Row = Record<string, unknown>;
type Table = { title: string; headers: string[]; rows: string[][] };
export type ResultView = { facts: [string, string][]; tables: Table[] };
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });

function show(value: unknown, localize = false): string {
  if (value === null || value === undefined) return '未定义';
  if (typeof value === 'number') return number.format(value);
  if (Array.isArray(value)) return value.map(item => show(item, localize)).join('、') || '无';
  const text = String(value);
  return localize && Object.hasOwn(valueLabels, text) ? valueLabels[text] : text;
}

function table(title: string, columns: string[][], rows: Row[]): Table {
  return {
    title,
    headers: columns.map(([key, label]) => label ?? fieldLabels[key] ?? key),
    rows: rows.map(row => columns.map(([key]) => show(row[key], ['power', 'interest', 'missing', 'testOutcome'].includes(key)))),
  };
}

export function viewFormResult(fields: Row): ResultView {
  const facts: ResultView['facts'] = [];
  const tables: Table[] = [];
  for (const [key, value] of Object.entries(fields)) {
    const label = fieldLabels[key] ?? key;
    if (Array.isArray(value) && value.length && value.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
      const columns = Object.keys(value[0]).map(column => [column]);
      tables.push(table(label, columns, value as Row[]));
    } else {
      facts.push([label, show(value)]);
    }
  }
  return { facts, tables };
}

export function viewToolResult(id: string, values: object, input: unknown): ResultView {
  const metrics = values as Row;
  const args = input as Row;
  const facts: [string, string][] = [];
  const tables: Table[] = [];
  if (id === 'critical-path') {
    facts.push(['最早完工', show(metrics.projectDuration) + ' ' + show(args.unit)]);
    const paths = metrics.criticalPaths as string[][];
    facts.push(['关键路径', paths.map(path => path.join(' → ')).join('；')]);
    tables.push(table('活动时间与总时差', [
      ['id'], ['name'], ['earliestStart', '最早开始'], ['earliestFinish', '最早完成'],
      ['latestStart', '最迟开始'], ['latestFinish', '最迟完成'], ['totalFloat', '总时差'],
    ], metrics.activities as Row[]));
  }
  if (id === 'pert-estimation') {
    facts.push(['加权估计', show(metrics.estimate) + ' ' + show(args.unit)],
      ['近似标准差', show(metrics.approximateStandardDeviation) + ' ' + show(args.unit)]);
  }
  if (id === 'risk-matrix') {
    tables.push(table('风险排序', [
      ['id'], ['name'], ['probabilityLabel', '概率'], ['impactLabel', '影响'], ['score', '分数'],
    ], metrics.ranked as Row[]));
    tables.push({
      title: '风险矩阵（影响 × 概率）',
      headers: ['影响', ...(args.probabilityLevels as string[])],
      rows: (metrics.matrix as { impactLabel: string; cells: string[][] }[]).slice().reverse()
        .map(row => [row.impactLabel, ...row.cells.map(cell => show(cell))]),
    });
  }
  if (id === 'stakeholder-matrix') {
    tables.push(table('利益相关者沟通建议', [
      ['id'], ['name'], ['power'], ['interest'], ['rationale'], ['suggestion', '建议'],
    ], metrics.stakeholders as Row[]));
  }
  if (id === 'raci-builder') {
    tables.push({
      title: '责任矩阵', headers: ['任务', ...(metrics.roles as { name: string }[]).map(role => role.name)],
      rows: (metrics.rows as { name: string; cells: string[][] }[]).map(row => [row.name, ...row.cells.map(cell => show(cell))]),
    });
  }
  if (id === 'moscow-prioritization') {
    const groups = metrics.groups as Record<string, Row[]>;
    for (const [priority, rows] of Object.entries(groups)) {
      tables.push(table(valueLabels[priority], [['id'], ['name'], ['rationale']], rows));
    }
  }
  if (id === 'rtm-builder') {
    const coverage = metrics.linkCoverage as number | null;
    facts.push(['链接覆盖率', coverage === null ? '未定义' : number.format(coverage * 100) + '%'],
      ['关联测试均通过的需求数', show(metrics.requirementsWithPassingTests)]);
    tables.push(table('需求追溯', [
      ['id'], ['name'], ['deliverableIds', '交付物 ID'], ['testIds', '测试 ID'], ['missing', '缺失链接'], ['testOutcome', '测试结果'],
    ], metrics.rows as Row[]));
  }
  return { facts, tables };
}
