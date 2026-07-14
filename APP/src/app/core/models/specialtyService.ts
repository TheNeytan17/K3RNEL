import { Service } from './service.model';
import { Specialty } from './specialty.model';

export interface SpecialtyService {
    serviceId?: number;
    specialtyId: number;

    service? : Service;
    specialty?: Specialty;
}

export interface ProfessionalSpecialtyCreateDto {
    professionalId: number;
    specialtyId: number;
}

export interface ProfessionalSpecialtyUpdateDto {
    professionalId: number;
    specialtyId: number;
}