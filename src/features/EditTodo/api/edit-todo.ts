import { $api } from '@/shared/api/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TODO_KEYS } from '@/shared/api/keys-factories/create-todo-factories';
import type { ManageTodoResponseDto } from '@/features/ManageTodo';
import { AxiosError } from 'axios';
import { ApiError } from '@/shared/types/api.types';
import { EditTodoDto } from '@/features/EditTodo/model/types/types';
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

export const useEditTodo = () => {
    const queryClient = useQueryClient();

    return useMutation<Todo, ApiError, EditTodoDto>({
        mutationFn: async (dto: EditTodoDto) => {
            try {
                const { data } = await $api.put<ManageTodoResponseDto>(
                    `/todos/${dto.todoId}`,
                    dto.todo
                );
                return data.data;
            } catch (e) {
                const error = e as AxiosError<ApiError>;
                throw (
                    error.response?.data || {
                        success: false,
                        message: 'Ошибка при обновлении задачи',
                    }
                );
            }
        },
        // TODO: объединить с useCreateTodo в общий cache-helper (todoCache.ts).
        onSuccess: (updatedTodo, { previousTodo }) => {
            const today = new Date();
            const cachedQueries = queryClient.getQueriesData<DataType>({
                queryKey: TODO_KEYS.lists(),
            });

            cachedQueries.forEach(([queryKey, old]) => {
                if (!old?.todos) return;

                const params = getCachedTodosParams(queryKey);
                if (!params) return;

                if (isDayTodosData(old)) {
                    if (params.view !== 'day' || !params.date) return;

                    const targetDay = parseISO(params.date);
                    const oldBucket = getTodoDayBucket(previousTodo, targetDay, today);
                    const newBucket = getTodoDayBucket(updatedTodo, targetDay, today);
                    const countDelta = Number(Boolean(newBucket)) - Number(Boolean(oldBucket));

                    const counts = {
                        ...old.counts,
                        all: Math.max(0, old.counts.all + countDelta),
                        active: updatedTodo.completed
                            ? old.counts.active
                            : Math.max(0, old.counts.active + countDelta),
                        completed: updatedTodo.completed
                            ? Math.max(0, old.counts.completed + countDelta)
                            : old.counts.completed,
                    };

                    const nextTodos = {
                        withDate: old.todos.withDate.filter(t => t.id !== updatedTodo.id),
                        withoutDate: old.todos.withoutDate.filter(t => t.id !== updatedTodo.id),
                    };

                    if (
                        newBucket &&
                        isTodoIncludedInStatus(params.status, updatedTodo.completed)
                    ) {
                        nextTodos[newBucket] = sortTodosForClient([
                            updatedTodo,
                            ...nextTodos[newBucket],
                        ]);
                    }

                    queryClient.setQueryData<GetTodosDayResponse>(queryKey, {
                        ...old,
                        counts,
                        todos: nextTodos,
                    });
                    return;
                }

                if (isListTodosData(old)) {
                    const nextTodos = {
                        overdue: old.todos.overdue.filter(t => t.id !== updatedTodo.id),
                        today: old.todos.today.filter(t => t.id !== updatedTodo.id),
                        thisWeek: old.todos.thisWeek.filter(t => t.id !== updatedTodo.id),
                        upcoming: old.todos.upcoming.filter(t => t.id !== updatedTodo.id),
                        withoutDate: old.todos.withoutDate.filter(t => t.id !== updatedTodo.id),
                        completed: old.todos.completed.filter(t => t.id !== updatedTodo.id),
                    };

                    if (isTodoIncludedInStatus(params.status, updatedTodo.completed)) {
                        if (updatedTodo.completed) {
                            nextTodos.completed = sortTodosForClient([
                                updatedTodo,
                                ...nextTodos.completed,
                            ]);
                        } else {
                            const category = getTodoCategory(updatedTodo);

                            nextTodos[category] = sortTodosForClient([
                                updatedTodo,
                                ...nextTodos[category],
                            ]);
                        }
                    }

                    queryClient.setQueryData<GetTodosListResponse>(queryKey, {
                        ...old,
                        todos: nextTodos,
                    });
                }
            });

            queryClient.invalidateQueries({ queryKey: TODO_KEYS.lists() });
        },
    });
};
