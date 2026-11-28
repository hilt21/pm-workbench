import { z } from 'zod';

const key = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/);
export const workspaceName = z.string().regex(/\S/).max(120);
const timestamp = z.iso.datetime();
const revision = z.number().int().nonnegative();
const trigger = <T extends string>(type: T) => z.strictObject({ type: z.literal(type) });

export const actionSchema = z.discriminatedUnion('type', [
  trigger('start'),
  trigger('pause'),
  trigger('resume'),
  trigger('begin-validation'),
  trigger('finish-validation'),
  trigger('recover-validation'),
  trigger('reopen'),
  trigger('save-step').extend({ stepId: key, input: z.json() }),
  trigger('approve').extend({
    reviewedRevision: revision, reviewer: workspaceName, rationale: z.string().regex(/\S/).max(2000),
  }),
]);

export const workspaceEventLimit = 400;

export const backupSchema = z.strictObject({
  schemaVersion: z.literal('1.0.0'),
  workspace: z.strictObject({
    id: key,
    name: workspaceName,
    playbookId: key,
    playbookVersion: z.literal('0.1.0'),
    createdAt: timestamp,
    importedFrom: key.optional(),
  }),
  events: z.array(z.strictObject({ revision, at: timestamp, action: actionSchema })).max(workspaceEventLimit),
});

export type Action = z.infer<typeof actionSchema>;
export type Backup = z.infer<typeof backupSchema>;
export type WorkspaceEvent = Backup['events'][number];
