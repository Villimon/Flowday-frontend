import { Icon } from '@/shared/ui/Icon/Icon';
import EditIcon from '@/shared/assets/edit-pen.svg';
import { FC, memo, ReactNode, useCallback, useMemo, useState } from 'react';
import { Todo } from '@/entities/Todos';
import type { ManageTodoDto, TodoFormData } from '@/features/ManageTodo';
import { toast } from 'react-toastify';
import { Modal } from '@/shared/ui';
import { TodoForm } from '@/features/ManageTodo';
import { useEditTodo } from '@/features/EditTodo/api/edit-todo';
import styles from './edit-todo.module.css';
import { formatToBackendISO } from '@/shared/lib/formatToISO';
import { formatToDisplay } from '@/shared/lib/formatToDisplay';

interface EditTodoProps {
    todo: Todo;
    renderTrigger?: (openModal: () => void) => ReactNode;
    className?: string;
}

export const EditTodo: FC<EditTodoProps> = memo(({ todo, className, renderTrigger }) => {
    const [isOpen, setIsOpen] = useState(false);

    const handleOpenModal = useCallback(() => {
        setIsOpen(true);
    }, []);

    const handleCloseModal = useCallback(() => {
        setIsOpen(false);
    }, []);

    const {
        mutate: editTodoMutate,
        error: mutationError,
        isPending,
        reset: resetMutation,
    } = useEditTodo();

    const handleEditTodo = useCallback(
        async (value: TodoFormData) => {
            resetMutation();

            const backendData: ManageTodoDto = {
                ...value,
                startDate: formatToBackendISO(value.startDate),
                endDate: formatToBackendISO(value.endDate),
            };

            editTodoMutate(
                { todo: backendData, todoId: todo.id, previousTodo: todo },
                {
                    onSuccess: () => {
                        toast.success(`Задача обновлена`);
                        handleCloseModal();
                    },
                    onError: error => {
                        toast.error(error.message || 'Ошибка при обновление');
                    },
                }
            );
        },
        [editTodoMutate, resetMutation, todo, handleCloseModal]
    );

    const initialFormData: TodoFormData | null = useMemo(() => {
        if (!isOpen) return null;

        return {
            title: todo.title,
            description: todo.description,
            labels: todo.labels?.map(label => label.id) || [],
            startDate: formatToDisplay(todo.startDate ?? ''),
            endDate: formatToDisplay(todo.endDate ?? ''),
        };
    }, [isOpen, todo.description, todo.labels, todo.title, todo.startDate, todo.endDate]);

    return (
        <div className={className}>
            {renderTrigger ? (
                renderTrigger(handleOpenModal)
            ) : (
                <div data-testid="edit-todo-button" className={styles.icon}>
                    <Icon
                        clickable
                        onClick={handleOpenModal}
                        aria-label="Редактирование задачи"
                        Svg={EditIcon}
                        color="primary"
                        width={22}
                        height={22}
                    />
                </div>
            )}
            {isOpen && initialFormData && (
                <Modal
                    isOpen={isOpen}
                    onClose={handleCloseModal}
                    disableClose={isPending}
                    title="Редактирование задачи"
                    size="md"
                >
                    <TodoForm
                        error={mutationError}
                        isLoading={isPending}
                        onCancel={handleCloseModal}
                        onSubmit={handleEditTodo}
                        submitText={'Сохранить'}
                        initialData={initialFormData}
                    />
                </Modal>
            )}
        </div>
    );
});

EditTodo.displayName = 'EditTodo';
