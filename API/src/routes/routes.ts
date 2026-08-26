import { Router } from 'express';
import { ServicesRoutes } from './service.routes';
import { UserRoutes } from './user.routes';
import { CategoryRoutes } from './category.routes';
import { SpecialtiesRoutes } from './specialties.routes';
import { ProfessionalRoutes } from './professional.routes';
import { AppointmentRoutes } from './appointment.routes';
import { ImageRoutes } from './image.routes';
import { ReviewRoutes } from './review.routes';
import { ReportRoutes } from './report.routes';
import { ImplantRoutes } from './implant.routes';

export class AppRoutes {
    static get routes(): Router {
        const router = Router();
        // ----Agregar las rutas----   
        router.use('/service', ServicesRoutes.routes)
        router.use('/user', UserRoutes.routes)
        router.use('/category', CategoryRoutes.routes)
        router.use('/specialties', SpecialtiesRoutes.routes)
        router.use('/professional', ProfessionalRoutes.routes)
        router.use('/appointment', AppointmentRoutes.routes)
        router.use('/images', ImageRoutes.routes)
        router.use('/review', ReviewRoutes.routes)
        router.use('/report', ReportRoutes.routes)
        router.use('/implant', ImplantRoutes.routes)
        return router;
    }
}
