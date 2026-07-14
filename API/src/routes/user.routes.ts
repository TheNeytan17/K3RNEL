import { Router } from "express";
import { UserController } from "../controllers/user.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { validateRequest } from "../middlewares/validate-request.middleware";
import { createUserSchema, updateUserSchema } from "../dtos/user.dto";

export class UserRoutes {
    static get routes(): Router {
        const router = Router()
        const controller = new UserController()
        //Rutas
        //locahost:3000/services/
        router.get('/', asyncHandler(controller.listar))
        router.get('/:id', asyncHandler(controller.obtenerPorId))
        router.post(
            "/",
            validateRequest(createUserSchema),
            asyncHandler(controller.crear)
        )
        router.put(
            "/:id",
            validateRequest(updateUserSchema),
            asyncHandler(controller.actualizar)
        )
        router.put(
            "/:id/state",
            asyncHandler(controller.changeState)
        )
        return router
    }
}
