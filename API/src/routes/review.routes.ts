import { Router } from "express";
import { ReviewController } from "../controllers/review.controller";
import { asyncHandler } from "../middlewares/async-handler.middleware";
import { authenticateToken } from "../middlewares/auth.middleware";
import { validateRequest } from "../middlewares/validate-request.middleware";
import { createReviewSchema } from "../dtos/review.dto";

export class ReviewRoutes {
    static get routes(): Router {
        const router = Router();
        const controller = new ReviewController();

        // POST /review — crear reseña (requiere sesión)
        router.post(
            "/",
            authenticateToken,
            validateRequest(createReviewSchema),
            asyncHandler(controller.crear),
        );

        // GET /review/profesional/:id — reseñas de un profesional
        router.get(
            "/profesional/:id",
            asyncHandler(controller.listarPorProfesional),
        );

        return router;
    }
}
