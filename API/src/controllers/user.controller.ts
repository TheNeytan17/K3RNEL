import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { userService } from '../services/user.service';
import { sendSuccess } from '../utils/http-response';
import { parseId } from '../utils/parse-id';
import { AppError } from '../utils/app-error';
import { AuthRequest } from '../middlewares/auth.middleware';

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

    registrar = async (
        request: Request,
        response: Response,
        next: NextFunction
    ) => {
        const usuario = await userService.registrar(request.body);

        return sendSuccess(
            response,
            usuario,
            "Usuario registrado correctamente",
            StatusCodes.CREATED
        );
    };

    login = async (request: Request, response: Response, next: NextFunction) => {
        try {
            const result = await userService.login(request.body);

            return sendSuccess(
                response,
                result,
                "Inicio de sesión correcto"
            );
        } catch (error) {
            const message = error instanceof Error
                ? error.message
                : "Credenciales incorrectas";

            if (
                message === "Correo o contraseña incorrectos" ||
                message === "El usuario se encuentra inactivo"
            ) {
                return response.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: "Credenciales incorrectas",
                });
            }

            next(error);
        }
    };

    perfil = async (request: AuthRequest, response: Response, next: NextFunction) => {
        const usuarioId = request.user?.id;

        if (!usuarioId) {
            return response.status(StatusCodes.UNAUTHORIZED).json({
                success: false,
                message: "Usuario no autenticado: " + usuarioId,
            });
        }

        const usuario = await userService.perfil(usuarioId);
        if (!usuario) {
            return response
                .status(StatusCodes.NOT_FOUND)
                .json({ success: false, message: "El usuario autenticado no existe: " + usuarioId })
        }
        return sendSuccess(
            response,
            usuario,
            "Perfil obtenido correctamente"
        );
    };

    actualizarPerfil = async (request: AuthRequest, response: Response, next: NextFunction) => {
        const usuarioId = request.user?.id;

        if (!usuarioId) {
            return response.status(StatusCodes.UNAUTHORIZED).json({
                success: false,
                message: "Usuario no autenticado: " + usuarioId,
            });
        }

        const usuario = await userService.actualizarPerfil(usuarioId, request.body);
        return sendSuccess(
            response,
            usuario,
            "Perfil actualizado correctamente"
        );
    };

    // Edición administrativa de usuarios: la verificación de rol ADMIN se
    // hace SIEMPRE en el servidor; el roleGuard del frontend es solo una
    // primera barrera de UX y no sustituye este chequeo.
    actualizar = async (request: AuthRequest, response: Response, next: NextFunction) => {
        const usuarioAutenticado = request.user;

        if (!usuarioAutenticado || usuarioAutenticado.role !== 'ADMIN') {
            throw AppError.forbidden("Solo un administrador puede editar usuarios");
        }

        const id = parseId(request.params.id);

        const usuario = await userService.actualizar(id, request.body);
        return sendSuccess(
            response,
            usuario,
            "Usuario actualizado correctamente"
        );
    };

    cambiarPassword = async (request: AuthRequest, response: Response, next: NextFunction) => {
        const usuarioId = request.user?.id;

        if (!usuarioId) {
            return response.status(StatusCodes.UNAUTHORIZED).json({
                success: false,
                message: "Usuario no autenticado: " + usuarioId,
            });
        }

        try {
            await userService.cambiarPassword(
                usuarioId,
                request.body.currentPassword,
                request.body.newPassword
            );

            return sendSuccess(
                response,
                null,
                "Contraseña actualizada correctamente"
            );
        } catch (error) {
            const message = error instanceof Error
                ? error.message
                : "Credenciales incorrectas";

            if (
                message === "Correo o contraseña incorrectos" ||
                message === "El usuario se encuentra inactivo"
            ) {
                return response.status(StatusCodes.UNAUTHORIZED).json({
                    success: false,
                    message: "Credenciales incorrectas",
                });
            }

            next(error);
        }
    };
}

