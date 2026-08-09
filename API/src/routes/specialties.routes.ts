import { Router } from "express";
import { SpecialtiesController } from "../controllers/specialties.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { createSpecialtySchema, updateSpecialtySchema } from "../dtos/specialties.dto";
import { validateRequest } from "../middlewares/validate-request.middleware";

export class SpecialtiesRoutes {
    static get routes(): Router {
        const router = Router()
        const controller = new SpecialtiesController()
        //Rutas
        //locahost:3000/services/
        router.get('/', asyncHandler(controller.listar))
        router.get('/active', asyncHandler(controller.listarActivos))
        router.get('/:id', asyncHandler(controller.obtenerPorId))
        router.post(
                    "/",
                    validateRequest(createSpecialtySchema),
                    asyncHandler(controller.crear)
                )
                router.put(
                    "/:id",
                    validateRequest(updateSpecialtySchema),
                    asyncHandler(controller.actualizar)
                )
                router.put(
                    "/:id/state",
                    asyncHandler(controller.changeState)
                )
        return router
    }
}
