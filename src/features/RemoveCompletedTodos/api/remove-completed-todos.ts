import { $api } from '@/shared/api/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { AxiosError } from 'axios';
import { ApiError } from '@/shared/types/api.types';
import { TODO_KEYS } from '@/shared/api/keys-factories/create-todo-factories';
import {
    getCachedTodosParams,
    getTodoDayBucket,
    isDayTodosData,
    isListTodosData,
    type DataType,
    type FetchTodoParams,
    type GetTodosDayResponse,
    type GetTodosListResponse,
    type Todo,
    type TodoStatus,
    type TodoView,
} from '@/entities/Todos';
import { RemoveCompletedTodosResponseDto } from '../model/types';

import { format, parseISO } from 'date-fns';

export interface RemoveCompletedTodosParams {
    view: TodoView;
    date?: Date;
    status: TodoStatus;
}

const getTodosFromData = (data: DataType): Todo[] => {
    if (isDayTodosData(data)) {
        return [...data.todos.withDate, ...data.todos.withoutDate];
    }

    return [
        ...data.todos.overdue,
        ...data.todos.today,
        ...data.todos.thisWeek,
        ...data.todos.upcoming,
        ...data.todos.withoutDate,
        ...data.todos.completed,
    ];
};

const getUniqueTodos = (todos: Todo[]): Todo[] => {
    const uniqueTodos = new Map<string, Todo>();

    todos.forEach(todo => {
        uniqueTodos.set(todo.id, todo);
    });

    return [...uniqueTodos.values()];
};

const getCompletedTodos = (data?: DataType): Todo[] => {
    if (!data?.todos) return [];

    return getUniqueTodos(getTodosFromData(data)).filter(todo => todo.completed);
};

const removeTodoIds = (todos: Todo[], ids: Set<string>): Todo[] =>
    todos.filter(todo => !ids.has(todo.id));

export const useRemoveCompletedTodos = ({ view, date, status }: RemoveCompletedTodosParams) => {
    const queryClient = useQueryClient();

    let formattedDate: string;
    const cacheFilters = [status, view] as string[];

    const queryParams: FetchTodoParams = {
        status,
        view,
    };

    if (view === 'day' && date) {
        formattedDate = format(date, 'yyyy-MM-dd');
        cacheFilters.push(formattedDate);
        queryParams.date = formattedDate;
    }

    const targetQueryKey = [...TODO_KEYS.list(cacheFilters), queryParams];

    return useMutation({
        mutationFn: async () => {
            try {
                const { data } = await $api.delete<RemoveCompletedTodosResponseDto>(
                    `/todos/completed`,
                    {
                        params: {
                            view,
                            date: formattedDate,
                        },
                    }
                );
                return data;
            } catch (e) {
                const error = e as AxiosError<ApiError>;
                throw (
                    error.response?.data || {
                        success: false,
                        message: 'Ошибка при удаление задач',
                    }
                );
            }
        },
        onMutate: async () => {
            // Отменяем все запросы списков, потому что обновляем и day, и list, и все статусы.
            await queryClient.cancelQueries({ queryKey: TODO_KEYS.lists() });

            const previousTodosQueries = queryClient.getQueriesData<DataType>({
                queryKey: TODO_KEYS.lists(),
            });

            const targetData = queryClient.getQueryData<DataType>(targetQueryKey);
            const deletedTodos = getCompletedTodos(targetData);

            if (!deletedTodos.length) {
                return { previousTodosQueries };
            }

            const deletedIds = new Set(deletedTodos.map(todo => todo.id));
            const today = new Date();

            previousTodosQueries.forEach(([queryKey, old]) => {
                if (!old?.todos) return;

                const params = getCachedTodosParams(queryKey);
                if (!params) return;

                if (isDayTodosData(old)) {
                    if (!params.date) return;

                    const targetDay = parseISO(params.date);
                    const removedInDay = deletedTodos.filter(
                        todo => getTodoDayBucket(todo, targetDay, today) !== null
                    ).length;

                    if (removedInDay === 0) return;

                    queryClient.setQueryData<GetTodosDayResponse>(queryKey, {
                        ...old,
                        counts: {
                            ...old.counts,
                            all: Math.max(0, old.counts.all - removedInDay),
                            completed: Math.max(0, old.counts.completed - removedInDay),
                        },
                        todos: {
                            withDate: removeTodoIds(old.todos.withDate, deletedIds),
                            withoutDate: removeTodoIds(old.todos.withoutDate, deletedIds),
                        },
                    });
                    return;
                }

                if (isListTodosData(old)) {
                    queryClient.setQueryData<GetTodosListResponse>(queryKey, {
                        ...old,
                        counts: {
                            ...old.counts,
                            all: Math.max(0, old.counts.all - deletedTodos.length),
                            completed: Math.max(0, old.counts.completed - deletedTodos.length),
                        },
                        todos: {
                            overdue: removeTodoIds(old.todos.overdue, deletedIds),
                            today: removeTodoIds(old.todos.today, deletedIds),
                            thisWeek: removeTodoIds(old.todos.thisWeek, deletedIds),
                            upcoming: removeTodoIds(old.todos.upcoming, deletedIds),
                            withoutDate: removeTodoIds(old.todos.withoutDate, deletedIds),
                            completed: removeTodoIds(old.todos.completed, deletedIds),
                        },
                    });
                }
            });

            return { previousTodosQueries };
        },
        onError: (err, _, context) => {
            if (context?.previousTodosQueries) {
                context.previousTodosQueries.forEach(([queryKey, queryData]) => {
                    queryClient.setQueryData(queryKey, queryData);
                });
            }
            toast.error(err.message || 'Ошибка при удалении задач');
        },
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: TODO_KEYS.lists(),
            });
            toast.success('Задачи удалены');
        },
    });
};
