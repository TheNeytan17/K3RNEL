import { Router } from "express";
import { reportController } from "../controllers/report.controller";
import { authenticateToken } from "../middlewares/auth.middleware";
import { asyncHandler } from "../middlewares/async-handler.middleware";

export class ReportRoutes {
  static get routes(): Router {
    const router = Router();

    // Todos los endpoints de reporte requieren autenticación
    router.use(authenticateToken);

    // GET /report/citas-estado
    router.get("/citas-estado", asyncHandler(reportController.citasPorEstado));

    // GET /report/citas-profesional
    router.get("/citas-profesional", asyncHandler(reportController.citasPorProfesional));

    // GET /report/calificaciones
    router.get("/calificaciones", asyncHandler(reportController.calificaciones));

    return router;
  }
}