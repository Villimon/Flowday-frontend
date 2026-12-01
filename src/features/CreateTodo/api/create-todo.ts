import { $api } from '@/shared/api/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TODO_KEYS } from '@/shared/api/keys-factories/create-todo-factories';
import type { ManageTodoDto, ManageTodoResponseDto } from '@/features/ManageTodo';
import { AxiosError } from 'axios';
import { ApiError } from '@/shared/types/api.types';
import { parseISO } from 'date-fns';

import {
    getCachedTodosParams,
    getTodoCategory,
    getTodoDayBucket,
    isDayTodosData,
    isListTodosData,
    isTodoIncludedInStatus,
    type DataType,
    type GetTodosDayResponse,
    type GetTodosListResponse,
    type Todo,
} from '@/entities/Todos';
import { sortTodosForClient } from '@/shared/lib/sortTodosForClient';

export const useCreateTodo = () => {
    const queryClient = useQueryClient();

    return useMutation<Todo, ApiError, ManageTodoDto>({
        mutationFn: async (dto: ManageTodoDto) => {
            try {
                const { data } = await $api.post<ManageTodoResponseDto>('/todos', dto);
                return data.data;
            } catch (e) {
                const error = e as AxiosError<ApiError>;
                throw (
                    error.response?.data || {
                        success: false,
                        message: 'Ошибка при создание задачи',
                    }
                );
            }
        },
        // TODO: вынести общий патч кэша для create/edit в todoCache.ts.
        onSuccess: newTodo => {
            const today = new Date();
            const cachedQueries = queryClient.getQueriesData<DataType>({
                queryKey: TODO_KEYS.lists(),
            });

            cachedQueries.forEach(([queryKey, old]) => {
                if (!old?.todos) return;

                const params = getCachedTodosParams(queryKey);
                if (!params) return;

                const counts = {
                    ...old.counts,
                    all: old.counts.all + 1,
                    active: old.counts.active + 1,
                };

                // В режиме дня обновляем только тот кэш, в чей день реально попадает задача.
                if (isDayTodosData(old)) {
                    if (params.view !== 'day' || !params.date) return;

                    const bucket = getTodoDayBucket(newTodo, parseISO(params.date), today);
                    if (!bucket) return;

                    if (!isTodoIncludedInStatus(params.status, false)) {
                        queryClient.setQueryData<GetTodosDayResponse>(queryKey, {
                            ...old,
                            counts,
                        });
                        return;
                    }

                    const nextTodos = { ...old.todos };
                    nextTodos[bucket] = sortTodosForClient([newTodo, ...old.todos[bucket]]);

                    queryClient.setQueryData<GetTodosDayResponse>(queryKey, {
                        ...old,
                        counts,
                        todos: nextTodos,
                    });
                    return;
                }

                // В режиме списка counts общие для всех задач, а массив зависит от статуса.
                if (isListTodosData(old)) {
                    if (!isTodoIncludedInStatus(params.status, false)) {
                        queryClient.setQueryData<GetTodosListResponse>(queryKey, {
                            ...old,
                            counts,
                        });
                        return;
                    }

                    const category = getTodoCategory(newTodo);
                    const nextTodos = { ...old.todos };
                    nextTodos[category] = sortTodosForClient([
                        newTodo,
                        ...old.todos[category],
                    ]);

                    queryClient.setQueryData<GetTodosListResponse>(queryKey, {
                        ...old,
                        counts,
                        todos: nextTodos,
                    });
                }
            });

            queryClient.invalidateQueries({
                queryKey: TODO_KEYS.lists(),
            });
        },
    });
};
