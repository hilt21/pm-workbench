import { expect, test } from '@playwright/test';

test('the Agent entry publishes exactly three canonical Skills with schemas', async ({ request, page }) => {
  const base = '/pm-workbench/';
  const index = await (await request.get(base + 'api/v1/index.json')).json();
  expect(index.skills).toEqual(['project-initiation', 'requirements-and-acceptance', 'project-health-review']);
  await page.goto(base + 'for-agents/');
  await expect(page.getByRole('heading', { name: 'For Agents', exact: true })).toBeVisible();
  const llms = await (await request.get(base + 'llms.txt')).text();
  expect(llms).toContain(base + 'for-agents/');
  for (const id of index.skills) {
    const response = await request.get(base + 'api/v1/skills/' + id + '.json');
    const record = await response.json();
    expect(record.id).toBe(id);
    const playbook = await request.get(new URL(record.playbook, response.url()).href);
    expect((await playbook.json()).id).toBe(id);
    if (index.preview) expect(record.href).toBeNull();
    else {
      expect(llms).toContain(record.href);
      const skill = await request.get(record.href);
      expect(await skill.text()).toContain('name: ' + id);
      await expect(page.getByRole('main').locator('a[href="' + record.href + '"]')).toBeVisible();
    }
  }
});
