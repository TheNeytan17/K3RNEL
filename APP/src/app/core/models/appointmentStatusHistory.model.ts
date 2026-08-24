import { AppointmentStatus } from './appointmentStatus.model';

/** Entrada del historial de estados de una cita (Prisma: AppointmentStatusHistory) */
export interface AppointmentStatusHistory {
    id: number;
    idAppointment: number;
    idUser: number;
    /** Estado anterior (null en la creación inicial) */
    oldStatus?: AppointmentStatus | null;
    status: AppointmentStatus;
    comment?: string | null;

    changedAt: Date;

    /** Usuario que ejecutó el cambio (incluido por el API) */
    user?: {
        id: number;
        name: string;
    };
}
