import { Router } from "express";
import { AppointmentController } from "../controllers/appointment.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { createAppointmentSchema, updateAppointmentSchema } from "../dtos/appointment.dto";
import { validateRequest } from "../middlewares/validate-request.middleware";
import { authenticateToken } from "../middlewares/auth.middleware";

export class AppointmentRoutes {
    static get routes(): Router {
        const router = Router()
        const controller = new AppointmentController()
        //Rutas
        //locahost:3000/services/
        router.get('/', asyncHandler(controller.listar))
        // GET /mi-agenda — Listar citas filtradas por rol del usuario autenticado
        router.get('/mi-agenda', authenticateToken, asyncHandler(controller.listarPorRol));
        router.get('/:id', asyncHandler(controller.obtenerPorId))
        router.post(
            "/",
            authenticateToken,
            validateRequest(createAppointmentSchema),
            asyncHandler(controller.crear)
        )
        // PATCH /:id/transition — Transicionar estado de cita
        router.patch(
            '/:id/transition',
            authenticateToken,
            asyncHandler(controller.transicionar)
        );
        router.put(
            "/:id",
            authenticateToken,
            validateRequest(updateAppointmentSchema),
            asyncHandler(controller.actualizar)
        )
        return router
    }
}
