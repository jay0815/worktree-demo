import { parsePageParams, pageEnvelope } from '../../src/api/pagination';

describe('parsePageParams', () => {
  it('uses defaults when query is empty', () => {
    expect(parsePageParams({})).toEqual({ page: 1, pageSize: 20, offset: 0 });
  });

  it('parses valid params', () => {
    expect(parsePageParams({ page: '2', pageSize: '50' })).toEqual({
      page: 2,
      pageSize: 50,
      offset: 50,
    });
  });

  it('clamps page to 1 when invalid', () => {
    expect(parsePageParams({ page: '0' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
    expect(parsePageParams({ page: 'abc' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
  });

  it('clamps pageSize to max 100', () => {
    expect(parsePageParams({ pageSize: '200' })).toEqual({
      page: 1,
      pageSize: 100,
      offset: 0,
    });
  });

  it('clamps pageSize to default 20 when invalid', () => {
    expect(parsePageParams({ pageSize: '0' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
    expect(parsePageParams({ pageSize: 'xyz' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
  });
});

describe('pageEnvelope', () => {
  it('wraps items with pagination metadata', () => {
    const result = pageEnvelope(['a', 'b'], 42, { page: 3, pageSize: 10, offset: 20 });
    expect(result).toEqual({ items: ['a', 'b'], page: 3, pageSize: 10, total: 42 });
  });
});
