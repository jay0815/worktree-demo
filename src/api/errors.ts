export const TODO_NOT_FOUND = { code: 10001, http: 404 } as const;
export const TODO_TITLE_REQUIRED = { code: 10011, http: 400 } as const;
export const TODO_TITLE_TYPE = { code: 10012, http: 400 } as const;
export const TODO_COMPLETED_TYPE = { code: 10013, http: 400 } as const;
export const TODO_ID_INVALID = { code: 10014, http: 400 } as const;
export const ROUTE_NOT_FOUND = { code: 90002, http: 404 } as const;
export const SYSTEM_INTERNAL = { code: 90001, http: 500 } as const;
