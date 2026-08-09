import { Router } from "express";
import { CategoryController } from "../controllers/category.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { validateRequest } from "../middlewares/validate-request.middleware";
import { createCategorySchema, updateCategorySchema } from "../dtos/category.dto";

export class CategoryRoutes {
    static get routes(): Router {
        const router = Router()
        const controller = new CategoryController()
        //Rutas
        //locahost:3000/services/
        router.get('/', asyncHandler(controller.listar))
        router.get('/active', asyncHandler(controller.listarActivos))
        router.get('/:id', asyncHandler(controller.obtenerPorId))
        router.post(
            "/",
            validateRequest(createCategorySchema),
            asyncHandler(controller.crear)
        )
        router.put(
            "/:id",
            validateRequest(updateCategorySchema),
            asyncHandler(controller.actualizar)
        )
        router.put(
            "/:id/state",
            asyncHandler(controller.changeState)
        )
        return router
    }
}
