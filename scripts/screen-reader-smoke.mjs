import { orcaTest as test } from '@guidepup/playwright';
import { expect } from '@playwright/test';

test.use({ browserName: 'firefox', headless: false, orcaStartOptions: { capture: true } });

const base = 'http://127.0.0.1:4322/pm-workbench/';

async function focusWebContent(page, orca) {
  await page.bringToFront();
  await page.getByRole('heading', { level: 1 }).click();
  await orca.perform(orca.keyboardCommands.CaretNavigator.StartOfFile);
  await orca.clearSpokenPhraseLog();
}

async function captureFields(orca, labels) {
  const nextField = orca.keyboardCommands.StructuralNavigator.NextFormField;
  let speech = [];
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await orca.perform(nextField, { capture: true });
    speech = await orca.spokenPhraseLog();
    if (labels.every(label => speech.some(phrase => phrase.includes(label)))) break;
  }
  console.log('Orca announcements:', JSON.stringify(speech));
  for (const label of labels) expect(speech.some(phrase => phrase.includes(label)), label).toBe(true);
}

test('Orca announces the PERT form field labels', async ({ page, orca }) => {
  await page.goto(base + 'tools/pert-estimation/');
  await expect(page.getByRole('spinbutton', { name: '乐观值' })).toBeVisible();
  await focusWebContent(page, orca);
  await captureFields(orca, ['乐观值', '最可能值']);
});

test('Orca announces the workspace field label', async ({ page, orca }) => {
  await page.goto(base + 'playbooks/project-initiation/');
  await expect(page.getByRole('textbox', { name: '工作区名称' })).toBeVisible();
  await focusWebContent(page, orca);
  await captureFields(orca, ['工作区名称']);
});
