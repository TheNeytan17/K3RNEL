import { Router } from "express";
import { UserController } from "../controllers/user.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { validateRequest } from "../middlewares/validate-request.middleware";
import { loginUserSchema, registerUserSchema, updateProfileSchema, changePasswordSchema, updateUserSchema } from "../dtos/user.dto";
import { authenticateToken } from "../middlewares/auth.middleware";

export class UserRoutes {
  static get routes(): Router {
    const router = Router();
    const controller = new UserController();

    // localhost:3000/user/

    router.get(
      "/perfil",
      authenticateToken,
      asyncHandler(controller.perfil)
    );

    // Auto-edición: ANTES de los patrones /:id para que no los capturen.
    // La identidad sale del token (authenticateToken), nunca del body.
    router.put(
      "/perfil",
      authenticateToken,
      validateRequest(updateProfileSchema),
      asyncHandler(controller.actualizarPerfil)
    );

    router.put(
      "/perfil/password",
      authenticateToken,
      validateRequest(changePasswordSchema),
      asyncHandler(controller.cambiarPassword)
    );

    router.get(
      "/:id",
      asyncHandler(controller.obtenerPorId)
    );

    // Edición administrativa: exige token; el rol ADMIN se valida dentro del
    // controller (no existe middleware de roles en este proyecto).
    router.put(
      "/:id",
      authenticateToken,
      validateRequest(updateUserSchema),
      asyncHandler(controller.actualizar)
    );

    router.get(
      "/",
      asyncHandler(controller.listar)
    );

    router.post(
      "/register",
      validateRequest(registerUserSchema),
      asyncHandler(controller.registrar)
    );

    router.post(
      "/login",
      validateRequest(loginUserSchema),
      asyncHandler(controller.login)
    );

    router.put(
      "/:id/state",
      asyncHandler(controller.changeState)
    );

    return router;
  }
}