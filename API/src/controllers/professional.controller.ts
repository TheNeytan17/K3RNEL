import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { professionalService } from '../services/professional.service';
import { parseId } from '../utils/parse-id';
import { sendSuccess } from '../utils/http-response';

export class ProfessionalController {
    listar = async (request: Request, response: Response, next: NextFunction) => {
        const { page, limit } = request.query;
        const parsedPage = parseInt(page as string, 10) || 1;
        const parsedLimit = parseInt(limit as string, 10) || 10;
        const resultado = await professionalService.listar(parsedPage, parsedLimit);
        return response.status(StatusCodes.OK).json({
            success: true,
            meta: resultado.meta,
            data: resultado.data,
        });
    };

    listarActivos = async (request: Request, response: Response, next: NextFunction) => {
        const resultado = await professionalService.listarActivos();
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

        const professional = await professionalService.obtenerPorId(id);
        if (!professional) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Professional not found" });
        }

        return response.status(StatusCodes.OK).json({ success: true, data: professional });
    };

    crear = async (request: Request, response: Response, next: NextFunction) => {
        const user = await professionalService.crear(request.body);
        return sendSuccess(
            response,
            user,
            "Professional created successfully",
            StatusCodes.CREATED
        );
    }

    actualizar = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const user = await professionalService.actualizar(id, request.body);
        return sendSuccess(
            response,
            user,
            "Professional updated successfully"
        );
    }

    changeState = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const user = await professionalService.changeState(id);
        if (!user) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Professional not found" });
        }
        return sendSuccess(
            response,
            user,
            "Professional state changed successfully"
        );
    }
}

