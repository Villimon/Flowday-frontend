import { isSameDay, startOfDay } from 'date-fns';
import { isTodoDailyRange } from '@/entities/Todos';
import type { Todo } from '@/entities/Todos';

const MINUTES_IN_DAY = 24 * 60;

const getMinutesOfDay = (date: Date): number => date.getHours() * 60 + date.getMinutes();

interface TodoMinutesForDay {
    startMinutes: number;
    endMinutes: number;
}

/**
 * Возвращает интервал задачи в минутах от полуночи для конкретного дня.
 *
 * Многодневный диапазон 13:00–15:00 трактуется как ежедневное окно.
 * Задача, пересекающая полночь (23:00–01:00), обрезается границами дня:
 * сегодня 23:00–24:00, завтра 00:00–01:00.
 */
export const getTodoMinutesForDay = (
    todo: Pick<Todo, 'startDate' | 'endDate'>,
    day: Date
): TodoMinutesForDay | undefined => {
    if (!todo.startDate && !todo.endDate) return undefined;

    const targetDay = startOfDay(day);
    const start = todo.startDate ? new Date(todo.startDate) : null;
    const end = todo.endDate ? new Date(todo.endDate) : null;

    // Есть только старт — задача относится только к своему дню.
    if (start && !end) {
        if (!isSameDay(start, targetDay)) return undefined;

        const startMinutes = getMinutesOfDay(start);
        return {
            startMinutes,
            endMinutes: Math.min(MINUTES_IN_DAY, startMinutes + 60),
        };
    }

    // Есть только конец — сохраняем прежнее поведение: блок за час до дедлайна.
    if (!start && end) {
        if (startOfDay(end) < targetDay) return undefined;

        const endMinutes = getMinutesOfDay(end) || MINUTES_IN_DAY;
        return {
            startMinutes: Math.max(0, endMinutes - 60),
            endMinutes,
        };
    }

    if (!start || !end) return undefined;

    const startDay = startOfDay(start);
    const endDay = startOfDay(end);

    if (targetDay < startDay || targetDay > endDay) return undefined;

    const startMinutes = getMinutesOfDay(start);

    // 3 декабря 13:00 – 8 декабря 15:00 → каждый день 13:00–15:00.
    if (isTodoDailyRange(todo)) {
        return {
            startMinutes,
            endMinutes: getMinutesOfDay(end),
        };
    }

    const dayStartMinutes = isSameDay(targetDay, startDay) ? startMinutes : 0;

    let endMinutes: number;

    if (isSameDay(targetDay, endDay)) {
        endMinutes = getMinutesOfDay(end);

        if (endMinutes === 0) {
            // 00:00 в день начала — это конец того же дня.
            // 00:00 в следующий день — задача уже закончилась, в этом дне её нет.
            if (!isSameDay(startDay, endDay)) return undefined;
            endMinutes = MINUTES_IN_DAY;
        }
    } else {
        // Задача продолжается через весь выбранный день.
        endMinutes = MINUTES_IN_DAY;
    }

    if (endMinutes <= dayStartMinutes) return undefined;

    return { startMinutes: dayStartMinutes, endMinutes };
};
