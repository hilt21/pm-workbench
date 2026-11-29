export type InputShape = {
  type?: string;
  properties?: Record<string, InputShape>;
  items?: InputShape;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  maxItems?: number;
  maxLength?: number;
  minItems?: number;
};

export type FieldIssue = { path: (string | number)[]; message: string };

export function describeInputIssue(code: string, message: string) {
  if (code !== 'INVALID_INPUT') return message;
  if (message.includes('received undefined')) return '请填写此字段。';
  if (message.includes('expected number')) return '请输入有效数字，核对允许的范围。';
  if (message.includes('expected array') || message.includes('array to have')) return '请核对记录数量和格式。';
  if (message.includes('ISO date')) return '请输入有效日期，格式为 YYYY-MM-DD。';
  return '请核对该字段的格式与长度。';
}

export const fieldLabels: Record<string, string> = {
  unit: '单位', activities: '活动', id: 'ID', name: '名称', duration: '工期', predecessors: '前置活动 ID',
  optimistic: '乐观值', mostLikely: '最可能值', pessimistic: '悲观值',
  probabilityLevels: '概率级别定义（低到高）', impactLevels: '影响级别定义（低到高）',
  risks: '风险', probability: '概率级别', impact: '影响级别',
  stakeholders: '利益相关者', power: '权力', interest: '利益', rationale: '理由',
  tasks: '任务', roles: '角色', assignments: '责任指派', taskId: '任务 ID', roleId: '角色 ID',
  responsibilities: '职责', requirements: '需求', priority: '优先级', deliverables: '交付物',
  tests: '测试', status: '测试状态', links: '追溯链接', requirementId: '需求 ID',
  targetType: '目标类型', targetId: '目标 ID',
  need: '业务需要', objective: '目标', evidence: '证据', inScope: '范围内',
  outOfScope: '范围外', constraints: '约束', sponsor: '发起人', lead: '负责人',
  authorization: '授权假设', tailoringRationale: '裁剪理由', context: '业务情境',
  criteria: '验收标准', conditions: '验收场景及条件', expected: '预期结果',
  statusDate: '报告日期（YYYY-MM-DD）', scope: '项目范围', baselineVersion: '基准版本',
  analysis: '偏差与风险分析', actions: '行动', owner: '责任人', due: '到期日期（YYYY-MM-DD）',
};

export const valueLabels: Record<string, string> = {
  low: '低', high: '高', must: 'Must 必须', should: 'Should 应有', could: 'Could 可有', wont: 'Won’t 本次排除',
  'not-run': '未运行', passed: '通过', failed: '失败', deliverable: '交付物', test: '测试',
};

export function emptyValue(shape: InputShape): unknown {
  if (shape.enum) return shape.enum[0];
  if (shape.properties) {
    return Object.fromEntries(Object.entries(shape.properties).map(([key, field]) => [key, emptyValue(field)]));
  }
  if (shape.items) return Array.from({ length: shape.minItems ?? 0 }, () => emptyValue(shape.items!));
  if (shape.type === 'number' || shape.type === 'integer') return shape.minimum ?? 0;
  return '';
}
