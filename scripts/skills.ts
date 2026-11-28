import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { parse } from 'yaml';
import { playbookRegistry } from '../playbooks/registry.ts';

const metadata = z.strictObject({
  name: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(64),
  description: z.string().min(1).max(1024),
  compatibility: z.string().min(1).max(500),
  metadata: z.strictObject({ version: z.string().regex(/^\d+\.\d+\.\d+$/), playbook: z.string() }),
});

export function loadSkills() {
  return playbookRegistry.map(playbook => {
    const path = 'skills/' + playbook.id + '/SKILL.md';
    const source = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    const parts = source.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]+)$/);
    if (!parts) throw new Error('Invalid SKILL.md frontmatter: ' + path);
    const skill = metadata.parse(parse(parts[1]));
    if (skill.name !== playbook.id || skill.metadata.playbook !== playbook.id || skill.metadata.version !== playbook.version) {
      throw new Error('Skill and Playbook ID/version mismatch: ' + path);
    }
    return {
      id: skill.name, description: skill.description, compatibility: skill.compatibility,
      version: skill.metadata.version, playbookId: playbook.id, path, source,
      methods: [...new Set(playbook.steps.map(step => step.methodId))],
      tools: playbook.steps.flatMap(step => step.toolId ?? []),
    };
  });
}
