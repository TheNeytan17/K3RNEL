import { ProfessionalProfileService } from '../services/professionalProfile.service';
import { MODE } from './mode.model';
import { ProfessionalService } from './professionalService.model';
import { ProfessionalSpecialty } from './professionalSpecialty.model';
import { Service } from './service.model';
import { Specialty } from './specialty.model';
import { User } from './user.model';

export interface ProfessionalProfile {
    id: number;
    idUser: number;
    title: string;
    description: string;
    yearsOfExperience: number;
    mode: MODE;
    address: string;
    hourlyRate: number;
    isAvailable: boolean;
    image: string;

    user: User;
    specialties: ProfessionalSpecialty[];
}

export interface ProfessionalProfileFormModel {
    title: string;
    description: string;
    yearsOfExperience: number;
    mode: MODE;
    address: string;
    hourlyRate: number;
    isAvailable: boolean;
    image: string;

    user: {
        name: string;
        email: string;
        password: string;
        phone: string;
    }
}

export interface ProfessionalProfileCreateDto {
    title: string;
    description: string;
    yearsOfExperience: number;
    mode: MODE;
    address: string;
    hourlyRate: number;
    isAvailable: boolean;
    image: string;

    user: {
        name: string;
        email: string;
        password: string;
        phone: string;
    }
}

export interface ProfessionalProfileUpdateDto {
    title: string;
    description: string;
    yearsOfExperience: number;
    mode: MODE;
    address: string;
    hourlyRate: number;
    isAvailable: boolean;
    image: string;

    user: {
        name: string;
        email: string;
        password: string;
        phone: string;
    }
}