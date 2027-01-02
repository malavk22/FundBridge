import type { ZodType } from 'zod';
import { childResources } from '../../../backend/src/modules/investors/portfolio.config';
import * as investors from '../../../backend/src/modules/investors/investors.schema';
import { listResources } from '../../../backend/src/modules/startups/lists.config';
import * as startups from '../../../backend/src/modules/startups/startups.schema';

// The real zod schema behind each save of the edit pages, by "METHOD /path" with :id for the ids.
// Tests only: the app itself never imports backend code.
const schemas: Record<string, ZodType> = {
  'PUT /startups/:id/basics': startups.basicsSchema,
  'PUT /startups/:id/product': startups.productSchema,
  'PUT /startups/:id/market': startups.marketSchema,
  'PUT /startups/:id/privacy': startups.privacySchema,
  'PUT /investors/:id': investors.profileSchema,
  'PUT /investors/:id/preferences': investors.preferencesSchema,
};
for (const { path, schema } of listResources) {
  schemas[`POST /startups/:id/${path}`] = schema;
  schemas[`PATCH /startups/:id/${path}/:id`] = schema.partial();
}
for (const { path, schema, patchSchema } of childResources) {
  schemas[`POST /investors/:id/${path}`] = schema;
  schemas[`PATCH /investors/:id/${path}/:id`] = patchSchema;
}

// What the real backend would refuse in this request, or null when it would accept it.
// key is "PUT /api/v1/investors/o2/preferences", like in mockApi.
export function backendProblem(key: string, body: unknown): string | null {
  const [method, url] = key.split(' ');
  const [owner, , list, item] = url.replace('/api/v1/', '').split('/');
  if (method === 'GET' || method === 'DELETE' || !['startups', 'investors'].includes(owner)) {
    return null;
  }
  const path = `${method} /${owner}/:id${list ? `/${list}` : ''}${item ? '/:id' : ''}`;
  const schema = schemas[path];
  if (!schema) return `${path}: no backend schema is listed in backendSchemas.ts`;
  const result = schema.safeParse(body);
  if (result.success) return null;
  const issues = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  return `${path}: ${issues.join(', ')}`;
}
