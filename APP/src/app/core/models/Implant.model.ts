import { BodyPart } from './bodyPart.model';
import { ImplantCategory } from './ImplantCategory.model';

export interface Implant {
    id: number;
    name: string;
    description: string;
    image: string;
    state: boolean;
    basePrice: number;

    categoryId: number;
    bodyPartId: number;

    category: ImplantCategory;
    bodyPart: BodyPart;

    createdAt: Date;
    updatedAt: Date;
}

export interface CategoryCreateDto {
    id: number;
    name: string;
    description: string;
    image: string;
    state: boolean;
    basePrice: number;

    categoryId: number;
    bodyPartId: number;

    createdAt: Date;
    updatedAt: Date;
}

export interface CategoryUpdateDto {
    id: number;
    name: string;
    description: string;
    image: string;
    state: boolean;
    basePrice: number;

    categoryId: number;
    bodyPartId: number;

    createdAt: Date;
    updatedAt: Date;
}