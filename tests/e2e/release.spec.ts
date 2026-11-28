import { expect, test } from '@playwright/test';
import { createRequire } from 'node:module';
import type { AxeResults } from 'axe-core';

declare global {
  interface Window { axe: typeof import('axe-core'); }
}

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');
const base = '/pm-workbench/';
const criticalPages = [
  '', 'map/', 'reference/earned-value-management/', 'tools/', 'tools/evm/',
  'tools/critical-path/', 'tools/risk-matrix/', 'playbooks/project-initiation/', 'for-agents/',
];

const viewports = [
  { width: 360, colorScheme: 'light' },
  { width: 1280, colorScheme: 'light' },
  { width: 1280, colorScheme: 'dark' },
] as const;
for (const { width, colorScheme } of viewports) {
  test(`WCAG automated checks and reflow at ${width}px (${colorScheme}) on critical routes`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme });
    const findings = [];
    for (const path of criticalPages) {
      await page.goto(base + path);
      for (const island of await page.locator('astro-island').all()) {
        await expect(island).not.toHaveAttribute('ssr', '');
      }
      await page.addScriptTag({ path: axePath });
      const result: AxeResults = await page.evaluate(() => window.axe.run({
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      }));
      findings.push({ path: base + path, violations: result.violations.map(rule => ({
        id: rule.id, selectors: rule.nodes.map(node => node.target),
      })) });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), base + path).toBeLessThanOrEqual(width);
    }
    expect(findings.flatMap(page => page.violations.map(rule => ({ path: page.path, ...rule })))).toEqual([]);
  });
}

test('keyboard focus and accessible names are exposed on the tool and workflow paths', async ({ page }) => {
  await page.goto(base + 'tools/pert-estimation/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: '跳转到内容', exact: true });
  await expect(skip).toBeFocused();
  expect(await skip.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
  await page.keyboard.press('Enter');
  await page.getByRole('spinbutton', { name: '乐观值' }).press('Tab');
  await expect(page.getByRole('spinbutton', { name: '最可能值' })).toBeFocused();
  const accessibility = await page.context().newCDPSession(page);
  const { nodes } = await accessibility.send('Accessibility.getFullAXTree');
  expect(nodes.some(node => node.role?.value === 'spinbutton' && node.name?.value === '最可能值')).toBe(true);
  expect(nodes.some(node => node.role?.value === 'status')).toBe(true);
  await page.goto(base + 'playbooks/project-initiation/');
  await expect(page.getByRole('textbox', { name: '工作区名称' })).toBeVisible();
  await expect(page.getByRole('button', { name: '创建工作区' })).toBeDisabled();
});

test('the production base path handles deep links, assets, the API and 404', async ({ request }) => {
  for (const route of ['', 'map/', 'reference/pert/', 'tools/critical-path/', 'playbooks/project-initiation/', 'for-agents/']) {
    const page = await request.get(base + route);
    expect(page.status(), route).toBe(200);
    expect(page.headers()['content-type']).toContain('text/html');
  }
  for (const route of ['llms.txt', 'api/v1/index.json', 'pagefind/pagefind.js', 'skills/project-initiation/SKILL.md']) {
    expect((await request.get(base + route)).status(), route).toBe(200);
  }
  expect((await request.get(base + 'does-not-exist/')).status()).toBe(404);
});
