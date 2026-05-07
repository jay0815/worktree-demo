export function ok<T>(data: T) {
  return { code: 0 as const, data, message: 'ok' as const };
}

export function fail(code: number, message: string) {
  return { code, data: null, message };
}
