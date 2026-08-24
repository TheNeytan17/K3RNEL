import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { reportService } from "../services/report.service";

export const reportController = {

  // GET /report/citas-estado
  // Query: ?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD&professionalId=N&categoryId=N
  citasPorEstado: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { dateFrom, dateTo, professionalId, categoryId } = req.query;

      const data = await reportService.citasPorEstado({
        dateFrom: dateFrom as string | undefined,
        dateTo: dateTo as string | undefined,
        professionalId: professionalId ? Number(professionalId) : undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
      });

      return res.status(StatusCodes.OK).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  // GET /report/citas-profesional
  // Query: ?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD
  // Si el rol es PROFESSIONAL, el backend filtra automáticamente por su ID
  citasPorProfesional: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user;
      const { dateFrom, dateTo } = req.query;

      // Si el usuario es PROFESSIONAL, solo ve sus propios datos
      let professionalId: number | undefined;
      if (user.role === "PROFESSIONAL") {
        const perfil = await (await import("../config/prisma")).prisma.professionalProfile.findUnique({
          where: { idUser: user.id },
          select: { id: true },
        });
        professionalId = perfil?.id;
      }

      const data = await reportService.citasPorProfesional({
        professionalId,
        dateFrom: dateFrom as string | undefined,
        dateTo: dateTo as string | undefined,
      });

      return res.status(StatusCodes.OK).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  // GET /report/calificaciones
  // Admin: todos | Professional: solo el suyo
  calificaciones: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user;

      let professionalId: number | undefined;
      if (user.role === "PROFESSIONAL") {
        const perfil = await (await import("../config/prisma")).prisma.professionalProfile.findUnique({
          where: { idUser: user.id },
          select: { id: true },
        });
        professionalId = perfil?.id;
      }

      const data = await reportService.calificaciones({ professionalId });

      return res.status(StatusCodes.OK).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
};