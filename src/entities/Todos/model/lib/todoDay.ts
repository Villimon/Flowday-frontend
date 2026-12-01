import { isAfter, isBefore, isSameDay, startOfDay } from 'date-fns';
import type { Todo } from '../types/types';

type TodoDates = Pick<Todo, 'startDate' | 'endDate'>;

export type TodoDayBucket = 'withDate' | 'withoutDate';

/**
 * Повторяет серверную проверку: время считается заданным, только если
 * в startDate (или endDate, если startDate нет) есть часы/минуты.
 */
export const hasTodoRealTime = (todo: TodoDates): boolean => {
    const dateValue = todo.startDate || todo.endDate;

    if (!dateValue) return false;

    const date = new Date(dateValue);

    return date.getHours() !== 0 || date.getMinutes() !== 0 || date.getSeconds() !== 0;
};

/**
 * Определяет, в какой блок дневного кэша попадает задача для targetDay.
 * null — задачи в этом дне нет.
 */
export const getTodoDayBucket = (
    todo: TodoDates,
    targetDay: Date,
    today = new Date()
): TodoDayBucket | null => {
    const target = startOfDay(targetDay);
    const todayStart = startOfDay(today);

    // Бэклог: задачи без времени сервер отдаёт только в сегодняшнем блоке «Без времени».
    if (!hasTodoRealTime(todo)) {
        return isSameDay(target, todayStart) ? 'withoutDate' : null;
    }

    const start = todo.startDate ? startOfDay(new Date(todo.startDate)) : todayStart;
    const end = todo.endDate ? startOfDay(new Date(todo.endDate)) : start;

    const isAfterStart = isAfter(target, start) || isSameDay(target, start);
    const isBeforeEnd = isBefore(target, end) || isSameDay(target, end);

    return isAfterStart && isBeforeEnd ? 'withDate' : null;
};
