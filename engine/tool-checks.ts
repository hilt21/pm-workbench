export type Issue = {
  code: string;
  path: (string | number)[];
  message: string;
};

export function issue(code: string, path: Issue['path'], message: string): Issue {
  return { code, path, message };
}

export function uniqueIds(key: string, rows: ReadonlyArray<{ id: string }>): Issue | undefined {
  const ids = new Set<string>();
  for (const [index, row] of rows.entries()) {
    if (ids.has(row.id)) return issue('DUPLICATE_ID', [key, index, 'id'], 'ID 已存在');
    ids.add(row.id);
  }
}
