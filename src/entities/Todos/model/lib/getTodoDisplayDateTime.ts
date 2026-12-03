import { Todo } from '@/entities/Todos/model/types/types';
import { isTodoDailyRange } from './todoSchedule';
import { parseISO, format, isSameDay, isSameMonth, isSameYear } from 'date-fns';
import { ru } from 'date-fns/locale';

export const getTodoDisplayDateTime = (todo: Todo): string => {
    if (!todo.startDate && !todo.endDate) return '';

    const start = todo.startDate ? parseISO(todo.startDate) : null;
    const end = todo.endDate ? parseISO(todo.endDate) : null;

    const hasStartTime = start ? start.getHours() !== 0 || start.getMinutes() !== 0 : false;
    const hasEndTime = end ? end.getHours() !== 0 || end.getMinutes() !== 0 : false;

    // === КЕЙС 1: ИЗОЛИРОВАННЫЕ ДАТЫ (Есть только что-то одно) ===

    // Есть только СТАРТ
    if (start && !end) {
        return hasStartTime
            ? format(start, 'd MMMM с HH:mm', { locale: ru }).replace(/ /g, '\u00A0')
            : format(start, 'd MMMM', { locale: ru }).replace(/ /g, '\u00A0');
    }

    // Есть только КОНЕЦ
    if (!start && end) {
        return hasEndTime
            ? format(end, 'd MMMM до HH:mm', { locale: ru }).replace(/ /g, '\u00A0')
            : format(end, 'd MMMM', { locale: ru }).replace(/ /g, '\u00A0');
    }

    // === КЕЙС 2: ЕСТЬ ОБЕ ДАТЫ (start и end гарантированно не null) ===

    // 2.0. Многодневный диапазон с временем — ежедневное окно.
    // 3 декабря 13:00 – 8 декабря 15:00 → «3–8 декабря, с 13:00 до 15:00».
    if (start && end && hasStartTime && hasEndTime && isTodoDailyRange(todo)) {
        const sameMonth = isSameMonth(start, end);
        const sameYear = isSameYear(start, end);
        const dateFormat = sameYear ? 'd MMMM' : 'd MMMM yyyy';
        const startLabel = sameMonth
            ? format(start, 'd', { locale: ru })
            : format(start, dateFormat, { locale: ru });
        const endLabel = format(end, dateFormat, { locale: ru });
        const dateRange = sameMonth ? `${startLabel}–${endLabel}` : `${startLabel} – ${endLabel}`;
        const timeRange = `с ${format(start, 'HH:mm')} до ${format(end, 'HH:mm')}`;

        return `${dateRange}, ${timeRange}`.replace(/ /g, '\u00A0');
    }

    const startDateTimeStr = hasStartTime
        ? format(start!, 'd MMMM HH:mm', { locale: ru }).replace(/ /g, '\u00A0')
        : format(start!, 'd MMMM', { locale: ru }).replace(/ /g, '\u00A0');

    // 2.1. Если старт и конец в один и тот же день
    if (isSameDay(start!, end!)) {
        if (hasEndTime) {
            // Если у старта не было времени, а у конца есть,
            // лучше вывести полный старт и время конца: "2 июля с 00:00" -> "2 июля 00:00 – 14:32"
            const baseStartStr = hasStartTime
                ? format(start!, 'd MMMM HH:mm', { locale: ru }).replace(/ /g, '\u00A0')
                : format(start!, 'd MMMM HH:mm', { locale: ru }).replace(/ /g, '\u00A0'); // Выведет 00:00 для наглядности интервала
            return `${baseStartStr} – ${format(end!, 'HH:mm')}`;
        }
        // Если время конца 00:00 в тот же день — показываем просто красивый старт
        return hasStartTime
            ? format(start!, 'd MMMM с HH:mm', { locale: ru })
            : format(start!, 'd MMMM', { locale: ru });
    }

    // 2.2. Если дни разные
    const endDateTimeStr = hasEndTime
        ? format(end!, 'd MMMM HH:mm', { locale: ru }).replace(/ /g, '\u00A0')
        : format(end!, 'd MMMM', { locale: ru }).replace(/ /g, '\u00A0');

    return `${startDateTimeStr} – ${endDateTimeStr}`;
};
