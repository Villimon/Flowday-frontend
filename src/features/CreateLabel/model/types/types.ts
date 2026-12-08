import type { Label } from '@/entities/Label';

export type LabelCreateDto = {
    name: string;
};

export type LabelCreateResponseDto = {
    success: boolean;
    message: string;
    data: Label;
};
