import { Router } from "express";
import { ImplantController } from "../controllers/implant.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { authenticateToken } from "../middlewares/auth.middleware";

export class ImplantRoutes {
    static get routes(): Router {
        const router = Router()
        const controller = new ImplantController()
        //Rutas
        //localhost:3000/implant/
        router.get('/', asyncHandler(controller.listar))
        router.get('/active', asyncHandler(controller.listarActivos))
        router.get('/:id', asyncHandler(controller.obtenerPorId))
        router.put(
            '/:id/state',
            authenticateToken,
            asyncHandler(controller.changeState)
        )
        return router
    }
}
