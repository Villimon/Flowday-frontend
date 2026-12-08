import type { TodoDayData } from '@/entities/Todos';
import { getTodoMinutesForDay } from '../../lib/getTodoMinutesForDay';
import { calculatePosition, resolveOverlappingTodos } from '../helpers/helpers';

type TimedTodo = TodoDayData['withDate'][number] & {
    startMinutes: number;
    endMinutes: number;
};

export const useDayTimelineData = (todos: TodoDayData | undefined, currentDate: Date) => {
    if (!todos?.withDate || todos.withDate.length === 0) {
        return { totalHours: 16, startHour: 7, endHour: 23, finalTodosToRender: [] };
    }

    // Обрезаем задачи по границам выбранного дня: задача 23:00–01:00
    // на сегодняшнем графике должна занимать 23:00–24:00.
    const timedTodos = todos.withDate
        .map(todo => {
            const interval = getTodoMinutesForDay(todo, currentDate);
            if (!interval) return null;

            return {
                ...todo,
                ...interval,
            };
        })
        .filter(Boolean) as TimedTodo[];

    if (timedTodos.length === 0) {
        return { totalHours: 16, startHour: 7, endHour: 23, finalTodosToRender: [] };
    }

    const { minMinutes, maxMinutes } = timedTodos.reduce(
        (acc, todo) => ({
            minMinutes: Math.min(acc.minMinutes, todo.startMinutes),
            maxMinutes: Math.max(acc.maxMinutes, todo.endMinutes),
        }),
        { minMinutes: 7 * 60, maxMinutes: 23 * 60 }
    );

    // Мин и макс время для графика дня в часах
    const startHour = Math.floor(minMinutes / 60);
    const endHour = Math.ceil(maxMinutes / 60);
    const totalHours = endHour - startHour;

    // Предварительный расчет координат
    const positionedTodos = timedTodos.map(todo => {
        const coords = calculatePosition(startHour, todo.startMinutes, todo.endMinutes);
        return {
            ...todo,
            top: coords.top,
            height: coords.height,
        };
    });

    // Распределяем колонки
    const finalTodosToRender = resolveOverlappingTodos(positionedTodos);

    return {
        totalHours,
        startHour,
        endHour,
        finalTodosToRender,
    };
};
