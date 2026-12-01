import type { ManageTodoDto } from '@/features/ManageTodo';
import type { Todo } from '@/entities/Todos';

export interface EditTodoDto {
    todo: ManageTodoDto;
    todoId: string;
    previousTodo: Todo;
}
