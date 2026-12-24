import { format, isValid, parseISO } from 'date-fns';

export const LEGAL_DOCUMENT_VERSION = '2026-12-24';

export const formatLegalDocumentDate = (isoDate: string): string => {
    const date = parseISO(isoDate);

    return isValid(date) ? format(date, 'dd.MM.yyyy') : isoDate;
};

export const LEGAL_OPERATOR = {
    name: 'Сидоров Олег Сергеевич',
    status: 'физическое лицо (не является индивидуальным предпринимателем)',
    inn: '481502685295',
    email: 'flowday@mail.ru',
    site: 'https://flowday-planner.com',
} as const;
