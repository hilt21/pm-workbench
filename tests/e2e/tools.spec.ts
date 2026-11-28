import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import examples from '../../fixtures/tool-examples.json' with { type: 'json' };

const base = '/pm-workbench/';
const boundary: Record<string, unknown> = {
  'critical-path': { unit: '天', activities: [{ id: 'A', name: '零工期里程碑', duration: 0, predecessors: [] }] },
  'pert-estimation': { unit: '天', optimistic: 0, mostLikely: 0, pessimistic: 0 },
  'risk-matrix': { ...examples['risk-matrix'], risks: [] },
  'stakeholder-matrix': { stakeholders: [] },
  'raci-builder': { ...examples['raci-builder'], assignments: [] },
  'moscow-prioritization': { requirements: [] },
  'rtm-builder': { requirements: [], deliverables: [], tests: [], links: [] },
};

function runCli(id: string, input: unknown) {
  const run = spawnSync(process.execPath, ['scripts/cli.ts', 'run', id, '--input', '-', '--json'], {
    encoding: 'utf8', input: JSON.stringify(input),
  });
  expect(run.error).toBeUndefined();
  const result = JSON.parse(run.stdout);
  expect(run.status).toBe(result.ok ? 0 : 2);
  return result;
}

test('tool index and public schemas raise all eight tools from the same registry', async ({ page, request }) => {
  const ids = ['evm-calculator', ...Object.keys(examples)];
  const index = await (await request.get(base + 'api/v1/index.json')).json();
  const list = spawnSync(process.execPath, ['scripts/cli.ts', 'list', '--json'], { encoding: 'utf8' });
  expect(JSON.parse(list.stdout)).toEqual({ tools: ids });
  expect(index.tools).toEqual(ids);
  await page.goto(base);
  await page.getByRole('main').getByRole('link', { name: '工具', exact: true }).press('Enter');
  await expect(page.getByRole('heading', { name: '工具', exact: true })).toBeVisible();
  for (const id of ids) {
    const tool = await (await request.get(base + 'api/v1/tools/' + id + '.json')).json();
    const recordURL = new URL(base + 'api/v1/tools/' + id + '.json', page.url());
    for (const schema of [tool.schema, tool.resultSchema]) {
      expect((await request.get(new URL(schema, recordURL).toString())).ok()).toBeTruthy();
    }
    await expect(page.getByRole('main').locator('a[href="' + tool.href + '"]')).toBeVisible();
  }
});

for (const [id, example] of Object.entries(examples)) {
  test(id + ' uses the same example, invalid input and boundary across Browser and CLI', async ({ page }) => {
    await page.goto(base + 'tools/' + id + '/');
    await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '');
    const result = page.getByTestId('result');
    expect(JSON.parse(await result.textContent() ?? '')).toEqual(runCli(id, example));
    await page.getByText('交换输入 JSON', { exact: true }).press('Enter');
    for (const input of [{}, boundary[id]]) {
      await page.getByRole('textbox', { name: '输入 JSON' }).fill(JSON.stringify(input));
      await page.getByRole('button', { name: '应用 JSON' }).press('Enter');
      expect(JSON.parse(await result.textContent() ?? '')).toEqual(runCli(id, input));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
}

test('saving a tool snapshot is explicit and uses only IndexedDB on the current origin', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', req => requests.push(req.url() + ' ' + (req.postData() ?? '')));
  await page.goto(base + 'tools/pert-estimation/');
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '');
  await page.getByRole('spinbutton', { name: '最可能值' }).fill('6');
  const changed = runCli('pert-estimation', { ...examples['pert-estimation'], mostLikely: 6 });
  expect(JSON.parse(await page.getByTestId('result').textContent() ?? '')).toEqual(changed);
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
  await page.getByRole('button', { name: '保存输入', exact: true }).press('Enter');
  await expect(page.getByRole('status')).toHaveText('输入已保存在此浏览器。');
  await page.reload();
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '');
  await expect(page.getByRole('spinbutton', { name: '最可能值' })).toHaveValue('4');
  await page.getByRole('button', { name: '读取保存的输入' }).press('Enter');
  await expect(page.getByRole('spinbutton', { name: '最可能值' })).toHaveValue('6');
  expect(JSON.parse(await page.getByTestId('result').textContent() ?? '')).toEqual(changed);
  await page.getByText('交换输入 JSON', { exact: true }).press('Enter');
  await page.getByRole('button', { name: '清除保存的输入' }).press('Enter');
  await expect(page.getByRole('status')).toHaveText('已清除已保存的输入。');
  expect(requests.every(request => request.startsWith('http://127.0.0.1:4321/'))).toBeTruthy();
  expect(requests.some(request => request.includes('mostLikely'))).toBeFalsy();
});
