import { ProfessionalProfile } from './professionalProfile.model';
import { Service } from './service.model';

export interface ProfessionalService {
    professionalId: number;
    serviceId: number;
    
    professional: ProfessionalProfile;
    service: Service;
}

export interface ProfessionalServiceCreateDto {
    professionalId: number;
    serviceId: number;
}

export interface ProfessionalServiceUpdateDto {
    professionalId: number;
    serviceId: number;
}