import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { reviewService } from "../services/review.service";
import { sendSuccess } from "../utils/http-response";

export class ReviewController {
    /** POST /review — el cliente califica una cita COMPLETADA propia */
    crear = async (request: Request, response: Response, next: NextFunction) => {
        try {
            const user = (request as any).user;
            if (!user) {
                return response.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: "Usuario no autenticado",
                });
            }

            const resena = await reviewService.crear(request.body, user.id);

            return sendSuccess(
                response,
                resena,
                "Reseña registrada correctamente",
                StatusCodes.CREATED,
            );
        } catch (error) {
            return next(error);
        }
    };

    /** GET /review/profesional/:id — reseñas de un profesional */
    listarPorProfesional = async (
        request: Request,
        response: Response,
        next: NextFunction,
    ) => {
        const idProfessional = Number(request.params.id);
        if (Number.isNaN(idProfessional)) {
            return response.status(StatusCodes.BAD_REQUEST).json({
                success: false,
                message: "ID inválido",
            });
        }

        const resenas = await reviewService.listarPorProfesional(idProfessional);
        return response.status(StatusCodes.OK).json({
            success: true,
            data: resenas,
        });
    };
}
