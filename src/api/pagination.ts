export interface PageParams {
  page: number;
  pageSize: number;
  offset: number;
}

export function parsePageParams(query: unknown): PageParams {
  const q = typeof query === 'object' && query !== null ? query as Record<string, unknown> : {};
  const rawPage = Number(q.page);
  const rawSize = Number(q.pageSize);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const sizeRaw = Number.isFinite(rawSize) && rawSize >= 1 ? Math.floor(rawSize) : 20;
  const pageSize = Math.min(sizeRaw, 100);
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function pageEnvelope<T>(items: T[], total: number, p: PageParams) {
  return { items, page: p.page, pageSize: p.pageSize, total };
}
