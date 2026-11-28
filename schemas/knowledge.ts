import { z } from 'zod';

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = z.string().trim().min(1);
const reviewStatus = z.enum(['draft', 'in_review', 'approved', 'needs_review']);
const httpsUrl = z.url().refine(value => value.startsWith('https://'), 'Source URL must use HTTPS');

export const knowledgeCategories = ['fundamentals', 'predictive', 'agile', 'business-analysis'] as const;
export const lifecycleStages = ['initiation', 'planning', 'delivery', 'monitoring', 'closure'] as const;
export const deliveryApproaches = ['predictive', 'adaptive', 'hybrid'] as const;

export const knowledgeEntrySchema = z.strictObject({
  id,
  title: text,
  kind: z.enum(['concept', 'method']),
  version: z.string().regex(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/, 'Expected major.minor.patch'),
  category: z.enum(knowledgeCategories),
  aliases: z.array(text).min(1),
  lifecycle: z.array(z.enum(lifecycleStages)).min(1),
  approaches: z.array(z.enum(deliveryApproaches)).min(1),
  reviewStatus,
  sources: z.array(z.strictObject({ sourceId: id, locator: text })).min(1),
  related: z.array(id).default([]),
  dependsOn: z.array(id).default([]),
  tool: id.optional(),
});

export const sourceRegistrySchema = z.record(id, z.strictObject({
  title: text,
  publisher: text,
  edition: text,
  url: httpsUrl,
  publicationDate: z.iso.date().nullable(),
  accessedAt: z.iso.date(),
  locator: text,
  reviewStatus: z.enum(['reviewed', 'needs_review']),
  rightsStatus: z.enum(['original', 'reference-only', 'licensed', 'pending', 'prohibited']),
}));

export const knowledgeMappingsSchema = z.array(z.strictObject({
  standardId: id,
  edition: text,
  sectionLocator: text,
  knowledgeId: id,
  relevance: z.enum(['direct', 'related', 'uncertain']),
  rationale: text,
  reviewStatus,
}));

export type KnowledgeEntry = z.infer<typeof knowledgeEntrySchema>;
export type KnowledgeSource = z.infer<typeof sourceRegistrySchema>[string];
export type KnowledgeMapping = z.infer<typeof knowledgeMappingsSchema>[number];
