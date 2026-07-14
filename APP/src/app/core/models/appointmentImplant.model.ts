import { Appointment } from './appointment.model';
import { Implant } from './Implant.model';

export interface AppointmentImplant {
    idAppointment: number;
    idImplant: number;
    quantity: number;
    unitPrice: number;

    appointment: Appointment;
    implant: Implant;
}

export interface AppointmentImplantCreateDto {
    name: string;
    descripcion?: string | null;
}

export interface AppointmentImplantUpdateDto {
    name?: string;
    descripcion?: string | null;
}