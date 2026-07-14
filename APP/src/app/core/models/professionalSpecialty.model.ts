import { ProfessionalProfile } from './professionalProfile.model';
import { Specialty } from './specialty.model';

export interface ProfessionalSpecialty {
    professionalId: number;
    specialtyId: number;
    
    professional: ProfessionalProfile;
    specialty: Specialty;
}

export interface ProfessionalSpecialtyCreateDto {
    professionalId: number;
    specialtyId: number;
}

export interface ProfessionalSpecialtyUpdateDto {
    professionalId: number;
    specialtyId: number;
}