import { Router } from "express";
import { UserController } from "../controllers/user.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { validateRequest } from "../middlewares/validate-request.middleware";
import { loginUserSchema, registerUserSchema } from "../dtos/user.dto";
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

    router.get(
      "/:id",
      asyncHandler(controller.obtenerPorId)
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