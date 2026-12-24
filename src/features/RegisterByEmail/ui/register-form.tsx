import { Button, HStack, Input, Text, VStack } from '@/shared/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { FC, memo, useCallback, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import clsx from 'clsx';
import { registerSchema, RegisterFormData } from '../model/schema/schema';
import { useRegisterByEmail } from '../api/use-register-by-email';
import { LEGAL_DOCUMENT_VERSION } from '@/shared/constants/legal';
import { getRouteConsent, getRoutePrivacy } from '@/shared/constants/router';
import styles from './register-form.module.css';

interface RegisterFormProps {
    onClose: () => void;
}

export const RegisterForm: FC<RegisterFormProps> = memo(({ onClose }) => {
    const ref = useRef<HTMLInputElement>(null);

    const { control, handleSubmit, reset } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            email: '',
            password: '',
            name: '',
            consent: false,
        },
        mode: 'onSubmit',
        reValidateMode: 'onChange',
    });

    const handleCloseModal = useCallback(() => {
        reset();
        onClose();
    }, [reset, onClose]);

    const {
        mutate: registerMutate,
        error: registerError,
        isPending: isRegisteringIn,
        reset: resetMutation,
    } = useRegisterByEmail();

    const isFormSubmitting = isRegisteringIn;

    const handleLogin = useCallback(
        (value: RegisterFormData) => {
            resetMutation();
            registerMutate(
                {
                    ...value,
                    policyVersion: LEGAL_DOCUMENT_VERSION,
                    consentVersion: LEGAL_DOCUMENT_VERSION,
                },
                {
                    onSuccess: () => {
                        toast.success(`Вы успешно зарегистрировались!`);
                        handleCloseModal();
                    },
                    onError: error => {
                        toast.error(error.message || 'Ошибка при регистрации');
                    },
                }
            );
        },
        [registerMutate, resetMutation, handleCloseModal]
    );

    return (
        <form onSubmit={handleSubmit(handleLogin)}>
            <VStack gap="8" fullWidth>
                <VStack gap="4" fullWidth>
                    <Controller
                        name="name"
                        control={control}
                        render={({ field, fieldState }) => (
                            <Input
                                {...field}
                                ref={ref}
                                placeholder="Введите ваше имя"
                                autoFocus
                                aria-required="true"
                                required
                                error={fieldState.error?.message}
                                isInvalid={!!fieldState.error}
                                label="Имя"
                                autoComplete="name"
                                disabled={isFormSubmitting}
                                aria-describedby={
                                    fieldState.error ? 'name-error' : 'name-description'
                                }
                            />
                        )}
                    />
                    <Controller
                        name="email"
                        control={control}
                        render={({ field, fieldState }) => (
                            <Input
                                {...field}
                                placeholder="Введите вашу почту"
                                aria-required="true"
                                required
                                error={fieldState.error?.message}
                                isInvalid={!!fieldState.error}
                                label="Почта"
                                type="email"
                                autoComplete="email"
                                disabled={isFormSubmitting}
                                aria-describedby={
                                    fieldState.error ? 'email-error' : 'email-description'
                                }
                            />
                        )}
                    />
                    <Controller
                        name="password"
                        control={control}
                        render={({ field, fieldState }) => (
                            <Input
                                {...field}
                                placeholder="Введите пароль"
                                aria-required="true"
                                required
                                error={fieldState.error?.message}
                                isInvalid={!!fieldState.error}
                                label="Пароль"
                                type="password"
                                disabled={isFormSubmitting}
                                aria-describedby={
                                    fieldState.error ? 'password-error' : 'password-description'
                                }
                            />
                        )}
                    />
                    <Controller
                        name="consent"
                        control={control}
                        render={({ field, fieldState }) => (
                            <div className={styles.consentBlock}>
                                <label className={styles.consentLabel} htmlFor="consent-checkbox">
                                    <input
                                        id="consent-checkbox"
                                        name={field.name}
                                        ref={field.ref}
                                        type="checkbox"
                                        checked={field.value}
                                        onChange={event => field.onChange(event.target.checked)}
                                        onBlur={field.onBlur}
                                        disabled={isFormSubmitting}
                                        className={clsx(
                                            styles.checkbox,
                                            fieldState.error && styles.checkboxError
                                        )}
                                        aria-invalid={!!fieldState.error}
                                        aria-describedby={
                                            fieldState.error ? 'consent-error' : undefined
                                        }
                                        data-testid="consent-checkbox"
                                    />
                                    <Text
                                        as="span"
                                        size="sm"
                                        variant="secondary"
                                        className={styles.consentText}
                                    >
                                        Я даю{' '}
                                        <Link
                                            className={styles.link}
                                            to={getRouteConsent()}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={event => event.stopPropagation()}
                                        >
                                            согласие на обработку персональных данных
                                        </Link>
                                        .
                                    </Text>
                                </label>
                                {fieldState.error && (
                                    <Text id="consent-error" variant="error" size="xs" role="alert">
                                        {fieldState.error.message}
                                    </Text>
                                )}
                            </div>
                        )}
                    />
                    {registerError && (
                        <Text variant="error" text={registerError.message} size="sm" />
                    )}
                </VStack>
                <VStack gap="4" fullWidth>
                    <HStack fullWidth gap="4" justify="end">
                        <Button
                            disabled={isFormSubmitting}
                            variant="outline"
                            onClick={handleCloseModal}
                        >
                            Закрыть
                        </Button>
                        <Button
                            loading={isFormSubmitting}
                            disabled={isFormSubmitting}
                            variant="filled"
                            type="submit"
                            data-testid="submit-register-button"
                        >
                            Зарегистрироваться
                        </Button>
                    </HStack>
                    <Text as="div" size="xs" variant="tertiary" className={styles.policyNotice}>
                        Нажимая кнопку «Зарегистрироваться», вы подтверждаете, что ознакомились с{' '}
                        <Link
                            className={styles.link}
                            to={getRoutePrivacy()}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Политикой в отношении обработки персональных данных
                        </Link>
                        .
                    </Text>
                </VStack>
            </VStack>
        </form>
    );
});

RegisterForm.displayName = 'RegisterForm';
