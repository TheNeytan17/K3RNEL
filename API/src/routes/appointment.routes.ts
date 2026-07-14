import { Router } from "express";
import { AppointmentController } from "../controllers/appointment.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { createAppointmentSchema, updateAppointmentSchema } from "../dtos/appointment.dto";
import { validateRequest } from "../middlewares/validate-request.middleware";

export class AppointmentRoutes {
    static get routes(): Router {
        const router = Router()
        const controller = new AppointmentController()
        //Rutas
        //locahost:3000/services/
        router.get('/', asyncHandler(controller.listar))
        router.get('/:id', asyncHandler(controller.obtenerPorId))
        router.post(
            "/",
            validateRequest(createAppointmentSchema),
            asyncHandler(controller.crear)
        )
        router.put(
            "/:id",
            validateRequest(updateAppointmentSchema),
            asyncHandler(controller.actualizar)
        )
        return router
    }
}
