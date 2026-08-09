import { Router } from "express";
import { ProfessionalController } from "../controllers/professional.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { createProfessionalSchema, updateProfessionalSchema } from "../dtos/professional.dto";
import { validateRequest } from "../middlewares/validate-request.middleware";

export class ProfessionalRoutes {
    static get routes(): Router {
        const router = Router()
        const controller = new ProfessionalController()
        //Rutas
        //locahost:3000/services/
        router.get('/', asyncHandler(controller.listar))
        router.get('/active', asyncHandler(controller.listarActivos))
        router.get('/:id', asyncHandler(controller.obtenerPorId))
        router.post(
            "/",
            validateRequest(createProfessionalSchema),
            asyncHandler(controller.crear)
        )
        router.put(
            "/:id",
            validateRequest(updateProfessionalSchema),
            asyncHandler(controller.actualizar)
        )
        router.put(
            "/:id/state",
            asyncHandler(controller.changeState)
        )
        return router
    }
}
