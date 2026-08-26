import { Router } from "express";
import { ServicesController } from "../controllers/service.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { createServiceSchema, updateServiceSchema } from "../dtos/service.dto";
import { validateRequest } from "../middlewares/validate-request.middleware";
import { authenticateToken } from "../middlewares/auth.middleware";

export class ServicesRoutes {
    static get routes(): Router {
        const router = Router()
        const controller = new ServicesController()
        //Rutas
        //locahost:3000/services/
        router.get('/', asyncHandler(controller.listar))
        router.get('/active', asyncHandler(controller.listarActivos))
        router.get('/:id', asyncHandler(controller.obtenerPorId))
        router.put(
            "/:id/state",
            authenticateToken,
            asyncHandler(controller.changeState)
        )
        router.post(
            "/",
            authenticateToken,
            validateRequest(createServiceSchema),
            asyncHandler(controller.crear)
        )
        router.put(
            "/:id",
            authenticateToken,
            validateRequest(updateServiceSchema),
            asyncHandler(controller.actualizar)
        )
        return router
    }
}
