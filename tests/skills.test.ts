import { readFileSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { loadSkills } from '../scripts/skills.ts';
import { findPlaybook } from '../playbooks/registry.ts';

const ids = ['project-initiation', 'requirements-and-acceptance', 'project-health-review'];

function cli(...args: string[]) {
  const result = spawnSync(process.execPath, ['scripts/cli.ts', ...args], { encoding: 'utf8' });
  return { status: result.status, value: JSON.parse(result.stdout) };
}

it('discovers three versioned project Skills and keeps their source canonical', () => {
  const skills = loadSkills();
  expect(skills.map(skill => skill.id)).toEqual(ids);
  for (const skill of skills) {
    const match = realpathSync('.agents/skills/' + skill.id + '/SKILL.md');
    expect(readFileSync(match, 'utf8')).toBe(skill.source);
    expect(skill.source).toContain('playbook ' + skill.id + ' --example --json');
    expect(skill.playbookId).toBe(skill.id);
    expect(skill.methods.length).toBeGreaterThan(1);
  }
  expect(cli('list', 'skills', '--json')).toEqual({ status: 0, value: { skills: ids } });
});

for (const id of ids) {
  it(id + ' executes its synthetic case through the CLI and validates result shape', () => {
    const result = cli('playbook', id, '--example', '--json');
    expect(result).toMatchObject({ status: 0, value: { ok: true, playbookId: id, status: 'needs_review' } });
    expect(findPlaybook(id)?.outputSchema.safeParse(result.value).success).toBe(true);
  });
}

it('a missing path returns an explicit structured failure and exit status 2', () => {
  const result = cli('playbook', ids[0], '--input', 'fixtures/no-such-workspace.json', '--json');
  expect(result).toMatchObject({ status: 2, value: { ok: false, playbookId: ids[0], validation: { code: 'INVALID_INPUT' } } });
});

it('a tool parse failure preserves the requested tool identity', () => {
  const result = cli('run', 'pert-estimation', '--input', 'fixtures/no-such-input.json', '--json');
  expect(result).toMatchObject({ status: 2, value: { ok: false, toolId: 'pert-estimation',
    validation: { code: 'INVALID_INPUT', path: [] } } });
});
