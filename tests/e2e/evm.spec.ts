import { expect, test, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import type { EvmInput } from '../../engine/evm.ts';

const sample = JSON.parse(readFileSync(new URL('../../fixtures/evm-01.json', import.meta.url), 'utf8')) as EvmInput;
const home = '/pm-workbench/';
const tool = `${home}tools/evm/`;
const parityCases = [
  { id: 'EVM-01', input: sample, status: 0 },
  { id: 'EVM-04', input: { ...sample, pv: 0, ev: 0, ac: 0 }, status: 0 },
  { id: 'EVM-05', input: { ...sample, ev: 0, ac: 10 }, status: 0 },
  { id: 'EVM-09', input: { ...sample, ev: 220 }, status: 2 },
] as const;

function storedData(page: Page) {
  return page.evaluate(async () => ({
    local: Object.entries(localStorage),
    session: Object.entries(sessionStorage),
    databases: await indexedDB.databases(),
  }));
}

test('reference and tool are keyboard accessible on the project base path', async ({ page }) => {
  await page.goto(home);
  await page.getByRole('link', { name: '查询挣值管理' }).press('Enter');
  await expect(page).toHaveURL(`${home}reference/earned-value-management/`);
  const expectedReviewBanners = process.env.PMW_REVIEW_PREVIEW === '0' ? 0 : 1;
  await expect(page.getByText('开发审核预览，禁止正式发布。')).toHaveCount(expectedReviewBanners);
  await page.getByRole('link', { name: '打开 EVM 工具' }).press('Enter');
  await expect(page).toHaveURL(tool);
  await expect(page.getByRole('heading', { name: /EVM Calculator/ })).toBeVisible();
  await expect(page.getByText('CPI 成本绩效指数')).toBeVisible();
  await expect(page.getByText('0.89', { exact: true })).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '跳转到内容', exact: true })).toBeFocused();
  await page.getByRole('link', { name: '查看挣值管理方法', exact: true }).press('Tab');
  await expect(page.locator('#pv')).toBeFocused();
  await expect(page.locator('#pv')).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Tab');
  await expect(page.locator('#ev')).toBeFocused();
  await page.getByText('结构化结果').press('Enter');
  await expect(page.getByTestId('result')).toBeVisible();
  await page.getByText('结构化结果').press('Enter');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: 'test-results/evm-mobile.png', fullPage: true });
});

test('invalid input gets field feedback and corrected costs update the budget interpretation', async ({ page }) => {
  await page.goto(tool);
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '');
  const cost = page.getByRole('textbox', { name: 'AC 实际成本', exact: true });
  await cost.fill('');
  await expect(cost).toHaveAttribute('aria-invalid', 'true');
  await expect(cost).toHaveAccessibleDescription('请输入金额。');
  await expect(page.getByRole('button', { name: '导出结果 JSON' })).toBeDisabled();
  await cost.fill('120');
  await expect(cost).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('按当前成本效率，预测完工成本高于预算 100 万元。')).toBeVisible();
  await expect(page.getByRole('button', { name: '导出结果 JSON' })).toBeEnabled();
});

test('Browser and CLI return the same JSON without transmitting or storing inputs', async ({ page, context }) => {
  const requests: Array<{ url: string; method: string }> = [];
  context.on('request', (request) => {
    if (/^https?:/.test(request.url())) requests.push({ url: request.url(), method: request.method() });
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(tool);
  await page.waitForLoadState('networkidle');
  const beforeEdits = await storedData(page);
  const beforeRequests = requests.length;

  for (const { id, input, status } of parityCases) {
    await test.step(id, async () => {
      for (const [field, value] of Object.entries(input)) await page.locator(`#${field}`).fill(String(value));
      const cli = spawnSync(process.execPath, ['scripts/cli.ts', 'run', 'evm-calculator', '--input', '-', '--json'], {
        input: JSON.stringify(input), encoding: 'utf8',
      });
      expect(cli.status).toBe(status);
      await expect.poll(async () => JSON.parse((await page.getByTestId('result').textContent()) ?? '{}'))
        .toEqual(JSON.parse(cli.stdout));
    });
  }

  await page.locator('#pv').fill('200');
  await page.locator('#ev').fill('200');
  await page.locator('#ac').fill('225');
  await expect(page.getByText('AC 实际成本（完工情形）')).toBeVisible();
  await expect(page.getByText('225.00 万元', { exact: true })).toBeVisible();
  await expect(page.getByText('请根据项目记录核实是否完工，以及最终成本。')).toBeVisible();
  await expect(page.getByText('EAC 预测完工成本')).toHaveCount(0);

  await page.locator('#ev').fill('80');
  await page.locator('#unit').fill('synthetic-local-unit');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出结果 JSON' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('evm-result.json');
  const downloaded = JSON.parse(await readFile((await download.path())!, 'utf8'));
  expect(downloaded.inputs.unit).toBe('synthetic-local-unit');
  expect(downloaded).toEqual(JSON.parse((await page.getByTestId('result').textContent()) ?? '{}'));
  expect(requests.slice(beforeRequests)).toEqual([]);
  expect(await storedData(page)).toEqual(beforeEdits);
  expect(await context.cookies()).toEqual([]);

  await page.reload();
  await expect(page.locator('#ev')).toHaveValue(String(sample.ev));
  await expect(page.locator('#unit')).toHaveValue(sample.unit);
  expect(requests.every(({ method, url }) => method === 'GET' &&
    url.startsWith('http://127.0.0.1:4321/pm-workbench/') && new URL(url).search === '')).toBe(true);
  expect(errors).toEqual([]);
});
