import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { implantService } from '../services/implant.service';
import { parseId } from '../utils/parse-id';
import { sendSuccess } from '../utils/http-response';
import { AuthRequest } from '../middlewares/auth.middleware';

export class ImplantController {
    listar = async (request: Request, response: Response, next: NextFunction) => {
        const resultado = await implantService.listar();
        return response.status(StatusCodes.OK).json({
            success: true,
            data: resultado,
        });

    };
    listarActivos = async (request: Request, response: Response, next: NextFunction) => {
        const resultado = await implantService.listarActivos();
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

        const implant = await implantService.obtenerPorId(id);
        if (!implant) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Implant not found" });
        }

        return response.status(StatusCodes.OK).json({ success: true, data: implant });
    };

    // Mutación de administración: requiere token + rol ADMIN
    // (mismo mecanismo inline que appointment.controller.crear; sin guard dedicado en el repo).
    changeState = async (request: AuthRequest, response: Response, next: NextFunction) => {
        if (!request.user || request.user.role !== 'ADMIN') {
            return response.status(StatusCodes.FORBIDDEN).json({
                success: false,
                message: "Acceso denegado",
            });
        }

        const id = parseId(request.params.id);
        const implant = await implantService.changeState(id);
        if (!implant) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Implant not found" });
        }
        return sendSuccess(
            response,
            implant,
            "Implant state changed successfully"
        );
    };
}
