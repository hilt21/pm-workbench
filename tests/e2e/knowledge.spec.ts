import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const home = '/pm-workbench/';
const queries = JSON.parse(readFileSync(new URL('../../fixtures/knowledge-search.json', import.meta.url), 'utf8')) as [string, string][];
const backlog = readFileSync(new URL('../../docs/MVP-BACKLOG.md', import.meta.url), 'utf8');
const expectedIds = [...backlog.matchAll(/^\|\s*\d{2}\s*\|\s*([a-z0-9-]+)\s*\|/gm)].map(match => match[1]).sort();

test('knowledge map reaches a method in three actions and shows four dimensions', async ({ page, request }) => {
  const response = await request.get(home + 'api/v1/index.json');
  expect(response.ok()).toBe(true);
  const index = await response.json();
  expect(index.methods).toHaveLength(40);
  expect(index.methods.map((entry: { id: string }) => entry.id).sort()).toEqual(expectedIds);
  expect(index.mappings).toHaveLength(16);
  if (process.env.PMW_REVIEW_PREVIEW === '0') {
    expect(index.preview).toBe(false);
    expect(index.methods.every((entry: { reviewStatus: string }) => entry.reviewStatus === 'approved')).toBe(true);
    expect(index.mappings.every((entry: { reviewStatus: string }) => entry.reviewStatus === 'approved')).toBe(true);
  }
  await page.goto(home);
  await page.getByRole('main').getByRole('link', { name: '知识地图' }).press('Enter');
  await expect(page).toHaveURL(home + 'map/');
  for (const section of ['知识领域', '生命周期', '交付方式', '认证映射']) {
    await expect(page.getByRole('heading', { name: section, exact: true })).toBeVisible();
  }
  await expect(page.getByText('CAPM Exam Content Outline · 2023')).toBeVisible();
  await expect(page.getByText('PMP Examination Content Outline · July 2026')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const domain = page.getByRole('region', { name: '知识领域' });
  await domain.getByText('预测式方法 (12)').press('Enter');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await domain.getByRole('link', { name: '关键路径法（Critical Path Method）' }).press('Enter');
  await expect(page).toHaveURL(home + 'reference/critical-path-method/');
  await expect(page.getByRole('heading', { name: '关键路径法（Critical Path Method）', exact: true })).toBeVisible();
});

test('site search opens a Chinese result using the keyboard', async ({ page }) => {
  await page.goto(home);
  await expect(page.locator('site-search button[data-open-modal]')).toBeEnabled();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('dialog');
  await expect(search).toBeVisible();
  await search.locator('input').fill('验收标准');
  await search.locator('a[href$="/reference/acceptance-criteria/"]').first().press('Enter');
  await expect(page).toHaveURL(home + 'reference/acceptance-criteria/');
});

test('Pagefind returns at least 18 of 20 fixed queries in its first three results', async ({ page }) => {
  expect(queries).toHaveLength(20);
  await page.goto(home);
  const outcomes = await page.evaluate(async ({ queries, home }) => {
    const pagefind = await import(home + 'pagefind/pagefind.js');
    const outcomes = [];
    for (const [query, expected] of queries) {
      const { results } = await pagefind.search(query);
      const hits = await Promise.all(results.slice(0, 3).map((result: { data: () => Promise<{ url: string }> }) => result.data()));
      const paths = hits.map(({ url }) => new URL(url, location.href).pathname);
      const rank = paths.indexOf(home + 'reference/' + expected + '/') + 1;
      outcomes.push({ query, expected, rank, paths });
    }
    return outcomes;
  }, { queries, home });
  for (const { query, rank, paths } of outcomes) {
    console.log('[Pagefind]', JSON.stringify({ query, rank, paths }));
  }
  expect(outcomes.filter(result => result.rank > 0).length).toBeGreaterThanOrEqual(18);
});
