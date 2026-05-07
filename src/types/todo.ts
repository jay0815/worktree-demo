export type Todo = {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateTodoInput = {
  title: string;
  description?: string;
};

// PUT /api/todos/:id 的部分更新输入。
// description: 不传 = 不动;传 null = 清空;传字符串 = 覆盖。
export type UpdateTodoInput = {
  title?: string;
  description?: string | null;
  completed?: boolean;
};

export type ListQuery = {
  completed?: boolean;
  keyword?: string;
  page: number;
  pageSize: number;
};

export type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};
