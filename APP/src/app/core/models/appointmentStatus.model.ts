export type AppointmentStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export interface AppointmentStatusOption {
    value: AppointmentStatus;
    label: string;
}