import { execFileSync } from 'node:child_process';
import { firefox } from '@playwright/test';

const browser = await firefox.launch({
  headless: false,
  firefoxUserPrefs: { 'accessibility.force_disabled': -1 },
});

function nativeKey(key) {
  execFileSync('xdotool', ['key', '--clearmodifiers', key], { timeout: 5000 });
}

async function activate(page) {
  await page.bringToFront();
  const windows = execFileSync('xdotool', ['search', '--sync', '--onlyvisible', '--name', 'PM Workbench'], {
    encoding: 'utf8', timeout: 8000,
  }).trim().split('\n');
  const windowId = windows.at(-1);
  execFileSync('xdotool', ['windowactivate', '--sync', windowId], { timeout: 5000 });
  execFileSync('xdotool', ['windowfocus', '--sync', windowId], { timeout: 5000 });
  await page.waitForTimeout(850);
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const base = 'http://127.0.0.1:4322/pm-workbench/';
  await page.goto(base + 'tools/pert-estimation/');
  await activate(page);
  await page.getByRole('spinbutton', { name: '乐观值' }).focus();
  await page.waitForTimeout(1000);
  nativeKey('Tab');
  await page.locator('#tool-input-mostLikely:focus').waitFor({ timeout: 5000 });
  await page.waitForTimeout(1000);
  nativeKey('Shift+Tab');
  await page.locator('#tool-input-optimistic:focus').waitFor({ timeout: 5000 });
  await page.waitForTimeout(1000);
  const save = page.getByRole('button', { name: '保存输入', exact: true });
  await save.focus();
  await page.waitForTimeout(850);
  nativeKey('Return');
  await page.getByText('输入已保存在此浏览器。', { exact: true }).waitFor();
  await page.waitForTimeout(1000);

  await page.goto(base + 'playbooks/project-initiation/');
  await activate(page);
  await page.getByRole('textbox', { name: '工作区名称' }).focus();
  await page.waitForTimeout(1000);
  nativeKey('Tab');
  await page.locator('#workspace-playbook:focus').waitFor({ timeout: 5000 });
  nativeKey('Shift+Tab');
  await page.locator('#workspace-name:focus').waitFor({ timeout: 5000 });
  await page.waitForTimeout(1000);
} finally {
  await browser.close();
}
