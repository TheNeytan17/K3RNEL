import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { userService } from '../services/user.service';
import { sendSuccess } from '../utils/http-response';
import { parseId } from '../utils/parse-id';

export class UserController {
    listar = async (request: Request, response: Response, next: NextFunction) => {
        const resultado = await userService.listar();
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

        const user = await userService.obtenerPorId(id);
        if (!user) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "User not found" });
        }

        return response.status(StatusCodes.OK).json({ success: true, data: user });
    };

    crear = async (request: Request, response: Response, next: NextFunction) => {
        const user = await userService.crear(request.body);
        return sendSuccess(
            response,
            user,
            "User created successfully",
            StatusCodes.CREATED
        );
    }

    actualizar = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const user = await userService.actualizar(id, request.body);
        return sendSuccess(
            response,
            user,
            "User updated successfully"
        );
    }

    changeState = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const user = await userService.changeState(id);
        if (!user) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "User not found" });
        }
        return sendSuccess(
            response,
            user,
            "User state changed successfully"
        );
    }
}

