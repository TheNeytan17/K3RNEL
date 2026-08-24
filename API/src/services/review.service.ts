import { prisma } from "../config/prisma";
import { AppError } from "../utils/app-error";
import { CreateReviewDto } from "../dtos/review.dto";

export const reviewService = {
    /**
     * Crea la reseña de una cita COMPLETADA.
     * Reglas:
     *  - Solo existe el CLIENTE de esa cita (idUser del token).
     *  - La cita debe estar COMPLETED.
     *  - Una sola reseña por cita (idAppointment @unique).
     *  - idProfessional se toma de la propia cita.
     */
    async crear(data: CreateReviewDto, idUser: number) {
        const appointment = await prisma.appointment.findUnique({
            where: { id: data.idAppointment },
            select: {
                id: true,
                idUser: true,
                idProfessional: true,
                status: true,
            },
        });

        if (!appointment) {
            throw AppError.notFound("Cita no encontrada");
        }

        if (appointment.idUser !== idUser) {
            throw AppError.forbidden(
                "Solo el cliente de la cita puede dejar una reseña",
            );
        }

        if (appointment.status !== "COMPLETED") {
            throw AppError.badRequest(
                "Solo se pueden calificar citas completadas",
            );
        }

        try {
            return await prisma.review.create({
                data: {
                    idUser,
                    idProfessional: appointment.idProfessional,
                    idAppointment: data.idAppointment,
                    rating: data.rating,
                    comment: data.comment ?? null,
                },
                include: {
                    user: { select: { id: true, name: true } },
                },
            });
        } catch (error) {
            // Carrera contra el unique constraint de idAppointment
            if ((error as { code?: string }).code === "P2002") {
                throw AppError.conflict("Ya calificaste esta cita");
            }
            throw error;
        }
    },

    /** Reseñas de un profesional (para futuros usos/reportes) */
    async listarPorProfesional(idProfessional: number) {
        return prisma.review.findMany({
            where: { idProfessional },
            orderBy: { createdAt: "desc" },
            include: { user: { select: { id: true, name: true } } },
        });
    },
};
