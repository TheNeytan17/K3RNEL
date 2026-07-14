import { Service } from './service.model';

export interface Category {
    id: number;
    name: string;
    description: string;
    state: boolean;
}

export interface CategoryCreateDto {
    name: string;
    descripcion?: string | null;
}

export interface CategoryUpdateDto {
    name?: string;
    descripcion?: string | null;
}