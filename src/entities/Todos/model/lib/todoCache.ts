import type {
    DataType,
    GetTodosDayResponse,
    GetTodosListResponse,
    TodoStatus,
    TodoView,
} from '../types/types';

export interface CachedTodosParams {
    status: TodoStatus;
    view: TodoView;
    date?: string;
}

/**
 * Достаёт параметры запроса из ключа useTodos:
 * ['todos', 'list', status, view, date?, { status, view, date? }]
 */
export const getCachedTodosParams = (queryKey: readonly unknown[]): CachedTodosParams | null => {
    const params = queryKey[queryKey.length - 1];

    if (!params || typeof params !== 'object') return null;

    const { status, view, date } = params as Partial<CachedTodosParams>;

    if (!status || !view) return null;

    return { status, view, date: typeof date === 'string' ? date : undefined };
};

export const isDayTodosData = (data: DataType): data is GetTodosDayResponse =>
    'withDate' in data.todos;

export const isListTodosData = (data: DataType): data is GetTodosListResponse =>
    'today' in data.todos;

export const isTodoIncludedInStatus = (status: TodoStatus, completed: boolean): boolean =>
    status === 'all' ||
    (status === 'active' && !completed) ||
    (status === 'completed' && completed);
