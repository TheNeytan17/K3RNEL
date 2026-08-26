import { Category } from './category.model';
import { MODE } from './mode.model';
import { ProfessionalProfile } from './professionalProfile.model';
import { SpecialtyService } from './specialtyService';

export interface Service {
    id: number;
    idProfessional: number;
    name: string;
    description?: string | null;
    basePrice: number;
    estimatedDuration: number;
    mode : MODE;
    state: boolean;
    allowsImplants: boolean;
    categoryId: number;

    category: Category;
    professionalProfile: ProfessionalProfile;

    specialties: SpecialtyService[];
}

export interface ServiceFormModel {
    idProfessional: number;
    name: string;
    description: string;
    basePrice: number;
    estimatedDuration: number;
    mode : MODE;
    categoryId: number;

    specialties: SpecialtyService[];
}

export interface ServiceCreateDto {
    idProfessional: number;
    name: string;
    description: string;
    basePrice: number;
    mode : MODE;
    categoryId: number;

    specialties: SpecialtyService[];
}

export interface ServiceUpdateDto {
    idProfessional: number;
    name: string;
    description: string;
    basePrice: number;
    estimatedDuration: number;
    mode: MODE;
    categoryId: number;

    specialties: SpecialtyService[];
}