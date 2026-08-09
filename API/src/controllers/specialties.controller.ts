import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { specialtiesService } from '../services/specialties.service';
import { sendSuccess } from '../utils/http-response';
import { parseId } from '../utils/parse-id';
import { userService } from '../services/user.service';

export class SpecialtiesController {
    listar = async (request: Request, response: Response, next: NextFunction) => {
        const resultado = await specialtiesService.listar();
        return response.status(StatusCodes.OK).json({
            success: true,
            data: resultado,
        });

    };
    listarActivos = async (request: Request, response: Response, next: NextFunction) => {
        const resultado = await specialtiesService.listarActivos();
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

        const specialty = await specialtiesService.obtenerPorId(id);
        if (!specialty) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Specialty not found" });
        }

        return response.status(StatusCodes.OK).json({ success: true, data: specialty });
    };

    crear = async (request: Request, response: Response, next: NextFunction) => {
        const specialty = await specialtiesService.crear(request.body);
        return sendSuccess(
            response,
            specialty,
            "Specialty created successfully",
            StatusCodes.CREATED
        );
    }

    actualizar = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const specialty = await specialtiesService.actualizar(id, request.body);
        return sendSuccess(
            response,
            specialty,
            "Specialty updated successfully"
        );
    }

    changeState = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const specialty = await specialtiesService.changeState(id);
        if (!specialty) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Specialty not found" });
        }
        return sendSuccess(
            response,
            specialty,
            "Specialty state changed successfully"
        );
    }
}

