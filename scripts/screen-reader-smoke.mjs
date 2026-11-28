import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const browser = await chromium.launch({
  headless: false,
  args: ['--force-renderer-accessibility', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const base = 'http://127.0.0.1:4322/pm-workbench/';
  await page.goto(base + 'tools/pert-estimation/');
  await page.getByRole('spinbutton', { name: '乐观值' }).focus();
  await page.waitForTimeout(1000);
  await page.keyboard.press('Tab');
  assert.equal(await page.getByRole('spinbutton', { name: '最可能值' }).evaluate(node => node === document.activeElement), true);
  await page.waitForTimeout(1000);
  const save = page.getByRole('button', { name: '保存输入', exact: true });
  await save.focus();
  await page.waitForTimeout(850);
  await page.keyboard.press('Enter');
  await page.getByText('输入已保存在此浏览器。', { exact: true }).waitFor();
  await page.waitForTimeout(1000);

  await page.goto(base + 'playbooks/project-initiation/');
  await page.getByRole('textbox', { name: '工作区名称' }).focus();
  await page.waitForTimeout(1000);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(850);
} finally {
  await browser.close();
}
