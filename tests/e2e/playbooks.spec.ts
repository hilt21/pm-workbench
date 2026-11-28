import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import examples from '../../fixtures/playbook-examples.json' with { type: 'json' };
import { addEvent, createWorkspace } from '../../engine/playbook.ts';
import { playbookRegistry } from '../../playbooks/registry.ts';

const base = '/pm-workbench/playbooks/';
const runner = (page: Page) => page.getByTestId('run-status');

async function visit(page: Page, id = '') {
  await page.goto(base + (id ? id + '/' : ''));
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '');
  await expect(page.getByRole('heading', { name: '本地工作区' })).toBeVisible();
}

async function create(page: Page, name: string) {
  await page.getByLabel('工作区名称').fill(name);
  await page.getByRole('button', { name: '创建工作区' }).click();
  await expect(runner(page)).toHaveText('草稿');
}

async function importFile(page: Page, content: string) {
  const form = page.locator('details').filter({ has: page.getByText('创建或导入工作区', { exact: true }) });
  if (await form.getAttribute('open') === null) await form.locator('summary').click();
  await page.getByLabel('JSON 备份').setInputFiles({
    name: 'workspace.json', mimeType: 'application/json', buffer: Buffer.from(content),
  });
  await page.getByRole('button', { name: '导入备份' }).click();
}

for (const playbook of playbookRegistry) {
  test(playbook.id + ' produces Browser/CLI parity and requires a user approval', async ({ page }) => {
    const name = '验收工位';
    const requests: string[] = [];
    page.on('request', request => requests.push(request.url() + (request.postData() ?? '')));
    await visit(page, playbook.id);
    await create(page, name);
    await page.getByRole('button', { name: '开始', exact: true }).press('Enter');
    await expect(runner(page)).toHaveText('进行中');
    await page.getByRole('button', { name: '验证交付物', exact: true }).click();
    await expect(page.getByRole('heading', { name: '检查项' })).toBeVisible();
    for (const [index, step] of playbook.steps.entries()) {
      await page.getByRole('button', { name: step.title, exact: true }).click();
      await page.getByRole('button', { name: '填入示例', exact: true }).click();
      await page.getByRole('button', { name: '保存步骤', exact: true }).click();
      await expect(page.getByText('已通过步骤检查', { exact: true })).toHaveCount(index + 1);
    }
    await page.getByRole('button', { name: '验证交付物', exact: true }).click();
    await expect(runner(page)).toHaveText('待人工审核');
    await expect(page.getByRole('button', { name: '批准交付物', exact: true })).toBeDisabled();
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: '导出交付物', exact: true }).click();
    const stream = await (await downloaded).createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk);
    const actual = JSON.parse(Buffer.concat(chunks).toString());
    const fixture = examples[playbook.id as keyof typeof examples];
    const cli = spawnSync(process.execPath, ['scripts/cli.ts', 'playbook', playbook.id, '--input', '-', '--json'], {
      encoding: 'utf8', input: JSON.stringify(fixture),
    });
    expect(cli.status).toBe(0);
    const expected = JSON.parse(cli.stdout);
    expect(actual).toMatchObject({ status: 'needs_review', approval: null, documents: expected.documents });
    await page.getByLabel('审核人').fill('本地测试角色');
    await page.getByLabel('批准理由').fill('合成数据与交付边界均已核对');
    await page.getByRole('button', { name: '批准交付物', exact: true }).press('Enter');
    await expect(runner(page)).toHaveText('已批准');
    const backupDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: '导出备份', exact: true }).click();
    const bytes = await (await backupDownload).createReadStream();
    const backup: Buffer[] = [];
    for await (const chunk of bytes) backup.push(chunk);
    await importFile(page, Buffer.concat(backup).toString());
    await expect(page.getByRole('heading', { name: name + '（导入）', exact: true })).toBeVisible();
    await expect(runner(page)).toHaveText('已批准');
    if (playbook.id === 'project-initiation') {
      await page.getByRole('button', { name: '重新编辑' }).click();
      await page.getByLabel('业务需要', { exact: true }).fill('试点目标已改变');
      await page.getByRole('button', { name: '保存步骤', exact: true }).click();
      await expect(page.getByText('待更新', { exact: true })).toHaveCount(3);
      await expect(page.getByRole('button', { name: '导出交付物' })).toHaveCount(0);
      await expect(page.getByText('批准人', { exact: false })).toHaveCount(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    expect(requests.every(url => url.startsWith('http://127.0.0.1:4321/') && !url.includes(name))).toBe(true);
  });
}

test('pause and reload preserve partial input, with explicit deletion confirmation', async ({ page }) => {
  await visit(page);
  await create(page, '暂停项目');
  await page.getByRole('button', { name: '开始', exact: true }).click();
  await page.getByLabel('业务需要', { exact: true }).fill('一项待完成的数据');
  await page.getByRole('button', { name: '暂停', exact: true }).click();
  await expect(runner(page)).toHaveText('已暂停');
  await visit(page);
  await page.getByRole('button', { name: '打开 暂停项目' }).click();
  await expect(runner(page)).toHaveText('已暂停');
  await page.getByRole('button', { name: '恢复', exact: true }).click();
  await expect(page.getByLabel('业务需要', { exact: true })).toHaveValue('一项待完成的数据');
  await page.getByText('删除工作区', { exact: true }).click();
  await page.getByRole('button', { name: '选择删除', exact: true }).click();
  await expect(page.getByRole('button', { name: '确认删除', exact: true })).toBeDisabled();
  await page.getByLabel('输入工作区名称以确认删除').fill('暂停项目');
  await page.getByRole('button', { name: '确认删除', exact: true }).click();
  await expect(page.getByRole('button', { name: '打开 暂停项目' })).toHaveCount(0);
});

test('stale tabs cannot overwrite a committed workspace revision', async ({ page, context }) => {
  await visit(page);
  await create(page, '同一项目');
  const other = await context.newPage();
  await visit(other);
  await other.getByRole('button', { name: '打开 同一项目' }).click();
  await expect(runner(other)).toHaveText('草稿');
  await page.getByRole('button', { name: '开始', exact: true }).click();
  await expect(runner(page)).toHaveText('进行中');
  await other.getByRole('button', { name: '开始', exact: true }).click();
  await expect(other.getByRole('status')).toContainText('工作区已变化');
  await expect(runner(other)).toHaveText('草稿');
  await other.getByRole('button', { name: '打开 同一项目' }).click();
  await expect(runner(other)).toHaveText('进行中');
});

test('bad imports preserve existing workspaces and a failed commit rolls back all stores', async ({ page }) => {
  await visit(page);
  await create(page, '保留项目');
  const date = '2026-11-28T00:00:00.000Z';
  const draft = createWorkspace('demo', '回滚试验', 'project-initiation', date);
  const started = addEvent(draft, { type: 'start' }, date);
  if (!started.ok) throw new Error(started.message);
  const result = addEvent(started.backup, {
    type: 'save-step', stepId: 'need', input: examples['project-initiation'].need,
  }, date);
  if (!result.ok) throw new Error(result.message);
  await importFile(page, '{bad json');
  await expect(page.getByRole('status')).not.toHaveText('');
  await importFile(page, JSON.stringify({ ...draft, schemaVersion: '2.0.0' }));
  await expect(page.getByRole('status')).toContainText('备份结构或版本');
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (value, key) {
      const request = add.call(this, value, key);
      if (this.name === 'events') add.call(this, value, key);
      return request;
    };
  });
  await importFile(page, JSON.stringify(result.backup));
  await expect(page.getByRole('status')).not.toHaveText('');
  const counts = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open('pmw-workbench', 1);
      request.onsuccess = () => resolve(request.result);
    });
    try {
      const names = ['workspaces', 'runs', 'artifacts', 'events'];
      const tx = database.transaction(names, 'readonly');
      return await Promise.all(names.map(name => new Promise<number>(resolve => {
        const request = tx.objectStore(name).count();
        request.onsuccess = () => resolve(request.result);
      })));
    } finally {
      database.close();
    }
  });
  expect(counts).toEqual([1, 1, 0, 0]);
  await expect(page.getByRole('button', { name: '打开 保留项目' })).toBeVisible();
  await expect(page.getByRole('button', { name: /打开 回滚试验/ })).toHaveCount(0);
});
