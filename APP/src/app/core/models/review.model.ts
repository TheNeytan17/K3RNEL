/** Reseña del cliente sobre una cita completada (Prisma: Review) */
export interface Review {
    id: number;
    idUser: number;
    idProfessional: number;
    /** La relación es 1:1 con la cita (@unique) */
    idAppointment: number;
    /** 1..5 */
    rating: number;
    comment?: string | null;

    /** Usuario que dejó la reseña (incluido por el API) */
    user?: {
        id: number;
        name: string;
    };

    createdAt: Date;
}

export interface CrearResenaPayload {
  idAppointment: number;
  rating: number;
  comment?: string;
}
