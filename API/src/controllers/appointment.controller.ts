import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { appointmentService } from '../services/appointment.service';
import { parseId } from '../utils/parse-id';
import { sendSuccess } from '../utils/http-response';
import { AuthRequest } from '../middlewares/auth.middleware';

export class AppointmentController {
    listar = async (request: Request, response: Response, next: NextFunction) => {
        const { page, limit } = request.query;
        const parsedPage = page !== undefined ? parseInt(page as string, 10) : 1;
        const parsedLimit = limit !== undefined ? parseInt(limit as string, 10) : 10;
        const safePage = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
        const safeLimit = Number.isNaN(parsedLimit) || parsedLimit < 0 ? 10 : parsedLimit;
        const resultado = await appointmentService.listar(safePage, safeLimit);
        return response.status(StatusCodes.OK).json({
            success: true,
            meta: resultado.meta,
            data: resultado.data,
        });
    };

    listarPorRol = async (request: Request, response: Response, next: NextFunction) => {
        try {
            const user = (request as any).user; // Viene del middleware de auth
            if (!user) {
                return response.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: 'Usuario no autenticado',
                });
            }

            const { page, limit } = request.query;
            const parsedPage = page !== undefined ? parseInt(page as string, 10) : 1;
            const parsedLimit = limit !== undefined ? parseInt(limit as string, 10) : 10;
            const safePage = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
            const safeLimit = Number.isNaN(parsedLimit) || parsedLimit < 0 ? 10 : parsedLimit;

            const resultado = await appointmentService.listarPorRol(
                user.id,
                user.role,
                safePage,
                safeLimit
            );

            return response.status(StatusCodes.OK).json({
                success: true,
                meta: resultado.meta,
                data: resultado.data,
            });
        } catch (error) {
            return response.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error instanceof Error ? error.message : 'Error al listar citas',
            });
        }
    };


    obtenerPorId = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);

        if (isNaN(id)) {
            return response.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Invalid ID" });
        }

        const appointment = await appointmentService.obtenerPorId(id);
        if (!appointment) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Appointment not found" });
        }

        return response.status(StatusCodes.OK).json({ success: true, data: appointment });
    };

    crear = async (request: AuthRequest, response: Response, next: NextFunction) => {
        // El idUser del token manda: un usuario solo puede crear citas para sí mismo,
        // salvo ADMIN que puede crear en nombre de otros.
        if (request.user && request.user.role !== 'ADMIN') {
            request.body.idUser = request.user.id;
        }

        const user = await appointmentService.crear(request.body);
        return sendSuccess(
            response,
            user,
            "User created successfully",
            StatusCodes.CREATED
        );
    }

    transicionar = async (request: Request, response: Response, next: NextFunction) => {
        try {
            const id = parseId(request.params.id);
            const { action, comment } = request.body;
            const user = (request as any).user;

            if (isNaN(id)) {
                return response.status(StatusCodes.BAD_REQUEST).json({
                    success: false,
                    message: 'ID inválido',
                });
            }

            if (!user) {
                return response.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: 'Usuario no autenticado',
                });
            }

            if (!['accept', 'reject', 'cancel', 'complete'].includes(action)) {
                return response.status(StatusCodes.BAD_REQUEST).json({
                    success: false,
                    message: 'Acción inválida. Debe ser: accept, reject, cancel o complete',
                });
            }

            const appointment = await appointmentService.transicionar(id, action, user.id, comment);

            return sendSuccess(
                response,
                appointment,
                `Cita ${action === 'accept' ? 'aceptada' : action === 'reject' ? 'rechazada' : action === 'complete' ? 'completada' : 'cancelada'}`
            );
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Error al cambiar estado de cita';
            return response.status(StatusCodes.BAD_REQUEST).json({
                success: false,
                message,
            });
        }
    };


    actualizar = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const user = await appointmentService.actualizar(id, request.body);
        return sendSuccess(
            response,
            user,
            "User updated successfully"
        );
    }
}

