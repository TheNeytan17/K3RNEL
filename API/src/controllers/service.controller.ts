import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { serviceService } from '../services/service.service';
import { parseId } from '../utils/parse-id';
import { sendSuccess } from '../utils/http-response';
import { AuthRequest } from '../middlewares/auth.middleware';
import { AppError } from '../utils/app-error';

/**
 * Autorización inline (mismo mecanismo que implant.controller.changeState y
 * appointment.controller.crear): el token manda, el cliente nunca decide
 * la propiedad del recurso.
 */
async function resolverIdPerfilPropio(request: AuthRequest): Promise<number> {
    const profile = await serviceService.obtenerPerfilPorUserId(request.user!.id);
    if (!profile) {
        throw AppError.forbidden("The authenticated user does not have a professional profile");
    }
    return profile.id;
}

function puedeMutar(role: string | undefined): boolean {
    return role === 'ADMIN' || role === 'PROFESSIONAL';
}

export class ServicesController {
    listar = async (request: Request, response: Response, next: NextFunction) => {

        const resultado = await serviceService.listar();
        return response.status(StatusCodes.OK).json({
            success: true,
            data: resultado,
        });

    };

    listarActivos = async (request: Request, response: Response, next: NextFunction) => {

        const resultado = await serviceService.listarActivos();
        return response.status(StatusCodes.OK).json({
            success: true,
            data: resultado,
        });

    };

    obtenerPorId = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        if (isNaN(id)) {
            return response.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Invalid ID" });
        }

        const service = await serviceService.obtenerPorId(id);
        if (!service) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Service not found" });
        }

        return response.status(StatusCodes.OK).json({ success: true, data: service });

    };

    crear = async (request: AuthRequest, response: Response, next: NextFunction) => {
        const user = request.user;
        if (!user || !puedeMutar(user.role)) {
            throw AppError.forbidden();
        }

        // PROFESSIONAL: se ignora cualquier idProfessional del cliente y se
        // fuerza el perfil propio resuelto desde el JWT (server-side).
        if (user.role === 'PROFESSIONAL') {
            request.body.idProfessional = await resolverIdPerfilPropio(request);
        }

        const created = await serviceService.crear(request.body);
        return sendSuccess(
            response,
            created,
            "Service created successfully",
            StatusCodes.CREATED
        );
    }

    actualizar = async (request: AuthRequest, response: Response, next: NextFunction) => {
        const user = request.user;
        if (!user || !puedeMutar(user.role)) {
            throw AppError.forbidden();
        }

        const id = parseId(request.params.id);

        // PROFESSIONAL: solo puede actualizar servicios de su propio perfil.
        if (user.role === 'PROFESSIONAL') {
            const existing = await serviceService.obtenerPorId(id);
            if (!existing) {
                throw AppError.notFound("Service not found");
            }
            if (existing.professionalProfile?.idUser !== user.id) {
                throw AppError.forbidden("You can only update services assigned to your own professional profile");
            }
            // El profesional no puede reasignar la propiedad del servicio.
            request.body.idProfessional = existing.idProfessional;
        }

        const updated = await serviceService.actualizar(id, request.body);
        return sendSuccess(
            response,
            updated,
            "Service updated successfully"
        );
    }

    changeState = async (request: AuthRequest, response: Response, next: NextFunction) => {
        const user = request.user;
        if (!user || !puedeMutar(user.role)) {
            throw AppError.forbidden();
        }

        const id = parseId(request.params.id);

        // PROFESSIONAL: misma regla de propiedad que actualizar.
        if (user.role === 'PROFESSIONAL') {
            const existing = await serviceService.obtenerPorId(id);
            if (!existing) {
                return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Service not found" });
            }
            if (existing.professionalProfile?.idUser !== user.id) {
                throw AppError.forbidden("You can only modify services assigned to your own professional profile");
            }
        }

        const result = await serviceService.changeState(id);
        if (!result) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Service not found" });
        }
        return sendSuccess(
            response,
            result,
            "Service state changed successfully"
        );
    }
}
