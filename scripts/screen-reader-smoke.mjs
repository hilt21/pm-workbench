import { orcaTest as test } from '@guidepup/playwright';
import { expect } from '@playwright/test';

test.use({ browserName: 'firefox', headless: false, orcaStartOptions: { capture: true } });

const base = 'http://127.0.0.1:4322/pm-workbench/';

async function openWebContent(page, path) {
  await page.goto(base + path);
  await page.bringToFront();
  await page.getByRole('heading', { level: 1 }).click();
}

async function verifyAnnouncement(orca, field, label) {
  await expect(field).toBeFocused();
  const whereAmI = orca.keyboardCommands.WhereAmIPresenter.WhereAmIBasic;
  await orca.perform(whereAmI, { capture: true });
  const speech = await orca.spokenPhraseLog();
  console.log('Orca announcements:', JSON.stringify(speech));
  expect(speech).toEqual(expect.arrayContaining([expect.stringContaining(label)]));
}

test('Orca announces the PERT form field labels in tab order', async ({ page, orca }) => {
  await openWebContent(page, 'tools/pert-estimation/');
  const optimistic = page.getByRole('spinbutton', { name: '乐观值', exact: true });
  const mostLikely = page.getByRole('spinbutton', { name: '最可能值', exact: true });

  await orca.clearSpokenPhraseLog();
  await optimistic.click();
  await verifyAnnouncement(orca, optimistic, '乐观值');

  await orca.clearSpokenPhraseLog();
  await page.keyboard.press('Tab');
  await verifyAnnouncement(orca, mostLikely, '最可能值');
});

test('Orca announces the workspace field label', async ({ page, orca }) => {
  await openWebContent(page, 'playbooks/project-initiation/');
  const name = page.getByRole('textbox', { name: '工作区名称', exact: true });

  await orca.clearSpokenPhraseLog();
  await name.click();
  await verifyAnnouncement(orca, name, '工作区名称');
});
