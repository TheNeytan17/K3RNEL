import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { serviceService } from '../services/service.service';
import { parseId } from '../utils/parse-id';
import { sendSuccess } from '../utils/http-response';
import { userService } from '../services/user.service';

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

    crear = async (request: Request, response: Response, next: NextFunction) => {
        const user = await serviceService.crear(request.body);
        return sendSuccess(
            response,
            user,
            "User created successfully",
            StatusCodes.CREATED
        );
    }

    actualizar = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const user = await serviceService.actualizar(id, request.body);
        return sendSuccess(
            response,
            user,
            "User updated successfully"
        );
    }

    changeState = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const user = await serviceService.changeState(id);
        if (!user) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Service not found" });
        }
        return sendSuccess(
            response,
            user,
            "Service state changed successfully"
        );
    }
}
