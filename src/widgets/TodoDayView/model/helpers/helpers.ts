import { PositionedTodo } from '../types/types';

export const calculatePosition = (
    timelineStartHour: number,
    startMinutes: number,
    endMinutes: number
): { top: number; height: number } => {
    const timelineStartMinutes = timelineStartHour * 60;
    const top = startMinutes - timelineStartMinutes;
    const height = endMinutes - startMinutes;

    return { top, height: height || 40 };
};

export const resolveOverlappingTodos = (
    todos: Omit<PositionedTodo, 'leftPercent' | 'widthPercent'>[]
): PositionedTodo[] => {
    const sorted = [...todos].sort((a, b) => a.top - b.top);
    const groups: Omit<PositionedTodo, 'leftPercent' | 'widthPercent'>[][] = [];

    sorted.forEach(todo => {
        const overlappingGroup = groups.find(group =>
            group.some(
                gtodo => todo.top < gtodo.top + gtodo.height && todo.top + todo.height > gtodo.top
            )
        );

        if (overlappingGroup) {
            overlappingGroup.push(todo);
        } else {
            groups.push([todo]);
        }
    });

    const result: PositionedTodo[] = [];

    groups.forEach(group => {
        const columnsCount = group.length;
        const width = 100 / columnsCount;

        group.forEach((todo, index) => {
            result.push({
                ...todo,
                widthPercent: width,
                leftPercent: index * width,
            });
        });
    });

    return result.sort((a, b) => a.top - b.top);
};
