import { isSameDay } from 'date-fns';
import type { Todo } from '../types/types';

const getMinutesOfDay = (date: Date): number => date.getHours() * 60 + date.getMinutes();

/**
 * Многодневный диапазон с обычным порядком времени считается ежедневным окном:
 * 3 декабря 13:00 – 8 декабря 15:00 → каждый день 13:00–15:00.
 *
 * Если время конца раньше или равно времени начала (23:00–02:00),
 * это непрерывный интервал с переходом через полночь, а не ежедневное окно.
 *
 * Ограничение: у задачи нет отдельного поля recurrence, поэтому это эвристика.
 */
export const isTodoDailyRange = (todo: Pick<Todo, 'startDate' | 'endDate'>): boolean => {
    if (!todo.startDate || !todo.endDate) return false;

    const start = new Date(todo.startDate);
    const end = new Date(todo.endDate);

    if (isSameDay(start, end)) return false;

    return getMinutesOfDay(end) > getMinutesOfDay(start);
};
