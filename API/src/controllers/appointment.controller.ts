import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { appointmentService } from '../services/appointment.service';
import { parseId } from '../utils/parse-id';
import { sendSuccess } from '../utils/http-response';

export class AppointmentController {
    listar = async (request: Request, response: Response, next: NextFunction) => {
        const { page, limit } = request.query;
        const parsedPage = parseInt(page as string, 10) || 1;
        const parsedLimit = parseInt(limit as string, 10) || 10;
        const resultado = await appointmentService.listar(parsedPage, parsedLimit);
        return response.status(StatusCodes.OK).json({
            success: true,
            meta: resultado.meta,
            data: resultado.data,
        });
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

    crear = async (request: Request, response: Response, next: NextFunction) => {
        const user = await appointmentService.crear(request.body);
        return sendSuccess(
            response,
            user,
            "User created successfully",
            StatusCodes.CREATED
        );
    }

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

