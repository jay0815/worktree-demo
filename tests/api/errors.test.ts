import {
  TODO_NOT_FOUND,
  TODO_TITLE_REQUIRED,
  TODO_TITLE_TYPE,
  TODO_COMPLETED_TYPE,
  TODO_ID_INVALID,
  ROUTE_NOT_FOUND,
  SYSTEM_INTERNAL,
} from '../../src/api/errors';

describe('error codes', () => {
  it.each([
    [TODO_NOT_FOUND, 10001, 404],
    [TODO_TITLE_REQUIRED, 10011, 400],
    [TODO_TITLE_TYPE, 10012, 400],
    [TODO_COMPLETED_TYPE, 10013, 400],
    [TODO_ID_INVALID, 10014, 400],
    [ROUTE_NOT_FOUND, 90002, 404],
    [SYSTEM_INTERNAL, 90001, 500],
  ])('%p has code %d and http %d', (err, expectedCode, expectedHttp) => {
    expect(err.code).toBe(expectedCode);
    expect(err.http).toBe(expectedHttp);
  });
});
