import { AppointmentImplant } from './appointmentImplant.model';
import { AppointmentStatus } from './appointmentStatus.model';
import { AppointmentStatusHistory } from './appointmentStatusHistory.model';
import { MODE } from './mode.model';
import { ProfessionalProfile } from './professionalProfile.model';
import { Review } from './review.model';
import { Service } from './service.model';
import { User } from './user.model';

export interface Appointment {
    id: number;
    idUser: number;
    idService: number;
    idProfessional: number;
    appointmentDate: Date;
    // Prisma serializa los campos Decimal como strings JSON ("9", "14.50").
    // Normalizar con Number() antes de hacer aritmética.
    startTime: number | string;
    endTime: number | string;
    mode: MODE;
    status: AppointmentStatus;
    userComment: string;
    professionalComment?: string;
    totalPrice: number;

    user: User;
    service: Service;
    professional: ProfessionalProfile;

    appointmentImplants?: AppointmentImplant[];
    /** Reseña del cliente (solo cuando existe; 1:1 con la cita) */
    reviews?: Review[];
    /** Historial de cambios de estado (más reciente primero) */
    appointmentStatusHistory?: AppointmentStatusHistory[];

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

    // Espeja el zod dto del API: implants: [{ id, quantity }]
    implants: { id: number; quantity: number }[];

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

export interface AppointmentListResponse {
  success: boolean;
  meta: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  data: Appointment[];
}