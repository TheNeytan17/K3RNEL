import { z } from "zod";

/**
 * Creación de reseña por parte del CLIENTE de una cita completada.
 * idUser e idProfessional se derivan server-side desde la cita/token.
 */
export const createReviewSchema = z.object({
    idAppointment: z
        .number({ error: "Debes indicar la cita" })
        .int()
        .positive("Debes indicar la cita"),
    rating: z
        .number({ error: "La calificación debe ser un número" })
        .int()
        .min(1, "La calificación debe ser entre 1 y 5")
        .max(5, "La calificación debe ser entre 1 y 5"),
    comment: z
        .string()
        .trim()
        .max(255, "El comentario no puede superar 255 caracteres")
        .optional(),
});

export type CreateReviewDto = z.infer<typeof createReviewSchema>;
