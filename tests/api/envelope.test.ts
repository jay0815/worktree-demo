import { ok, fail } from '../../src/api/envelope';

describe('ok', () => {
  it('returns success envelope with data', () => {
    expect(ok({ id: 1 })).toEqual({ code: 0, data: { id: 1 }, message: 'ok' });
  });
});

describe('fail', () => {
  it('returns error envelope with code and message', () => {
    expect(fail(10001, 'Todo not found')).toEqual({
      code: 10001,
      data: null,
      message: 'Todo not found',
    });
  });
});
