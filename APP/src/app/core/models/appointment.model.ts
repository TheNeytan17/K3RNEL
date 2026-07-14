import { AppointmentImplant } from './appointmentImplant.model';
import { AppointmentStatus } from './appointmentStatus.model';
import { MODE } from './mode.model';
import { ProfessionalProfile } from './professionalProfile.model';
import { Service } from './service.model';
import { User } from './user.model';

export interface Appointment {
    id: number;
    idUser: number;
    idService: number;
    idProfessional: number;
    appointmentDate: Date;
    startTime: number;
    endTime: number;
    mode: MODE;
    status: AppointmentStatus;
    userComment: string;
    professionalComment?: string;
    totalPrice: number;

    user: User;
    service: Service;
    professional: ProfessionalProfile;

    appointmentImplants?: AppointmentImplant[];

    createdAt: Date;
    updatedAt: Date;
}

export interface AppointmentFormModel {
    idUser: number;
    idService: number;
    idProfessional: number;
    appointmentDate: Date;
    startTime: number | string;
    endTime: number | string;
    mode: MODE;
    userComment: string;
    professionalComment?: string;

    appointmentImplants?: AppointmentImplant[];
}

export interface AppointmentCreateDto {
    idUser: number;
    idService: number;
    idProfessional: number;
    appointmentDate: Date;
    startTime: number | string;
    endTime: number | string;
    mode: MODE;
    userComment?: string;
    professionalComment?: string;

    appointmentImplants: AppointmentImplant[];

    createdAt: Date;
    updatedAt: Date;
}

export interface AppointmentUpdateDto {
    id: number;
    idUser: number;
    idService: number;
    idProfessional: number;
    appointmentDate: Date;
    startTime: number | string;
    endTime: number | string;
    mode: MODE;
    status: AppointmentStatus;
    userComment?: string;
    professionalComment?: string;

    createdAt: Date;
    updatedAt: Date;
}