import type { Todo } from '@/entities/Todos';
import type { TodoFormData } from '../schema/schema';

export type ManageTodoDto = TodoFormData;

export type ManageTodoResponseDto = {
    success: boolean;
    message: string;
    data: Todo;
};
