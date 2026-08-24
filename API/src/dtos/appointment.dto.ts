import { z } from "zod";
import { AppointmentStatus, Mode } from "../../generated/prisma/enums";

export const createAppointmentSchema = z.object({
    idUser: z.number().int().positive(),

    idProfessional: z.number().int().positive(),

    idService: z.number().int().positive(),

    // Coerciona el ISO string que llega por HTTP a un objeto Date
    // y bloquea fechas anteriores al día de hoy (server time).
    appointmentDate: z.coerce.date().refine(
        (date) => {
            const startOfToday = new Date();
            startOfToday.setHours(0, 0, 0, 0);
            return date.getTime() >= startOfToday.getTime();
        },
        { message: "appointmentDate cannot be in the past" }
    ),

    // Permitimos números decimales para duraciones fraccionadas (ej: 1.5, 2.5)
    startTime: z.number().min(0).max(24),

    endTime: z.number().min(0).max(24),

    mode: z
        .enum([Mode.PRESENTIAL, Mode.VIRTUAL, Mode.HYBRID])
        .optional(),

    status: z
        .enum([
            AppointmentStatus.PENDING,
            AppointmentStatus.ACCEPTED,
            AppointmentStatus.REJECTED,
            AppointmentStatus.CANCELLED,
            AppointmentStatus.COMPLETED
        ])
        .optional(),

    userComment: z
        .string()
        .trim()
        .max(255)
        .optional(),

    professionalComment: z
        .string()
        .trim()
        .max(255)
        .optional(),

    implants: z.array(
        z.object({
            id: z.number().int().positive(),
            quantity: z.number().int().positive()
        })
    ).optional()
});

export const updateAppointmentSchema = createAppointmentSchema.partial();

export type CreateAppointmentDto = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentDto = z.infer<typeof updateAppointmentSchema>;