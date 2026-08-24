import { AppointmentStatus } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";

// ─────────────────────────────────────────────────────────────
// Tipos de retorno
// ─────────────────────────────────────────────────────────────

export interface ReporteCitasPorEstado {
  resumen: Record<AppointmentStatus, number>;
  total: number;
  filtros: { dateFrom?: string; dateTo?: string; professionalId?: number; categoryId?: number };
}

export interface FilaReporteProfesional {
  professionalId: number;
  professionalName: string;
  totalCitas: number;
  citasCompletadas: number;
  citasCanceladas: number;
  citasAceptadas: number;
  citasPendientes: number;
  citasRechazadas: number;
  ingresoEstimado: number;
}

export interface FilaReporteCalificaciones {
  professionalId: number;
  professionalName: string;
  totalResenas: number;
  promedioCalificacion: number;
  distribucion: Record<number, number>; // { 1: 0, 2: 1, 3: 2, 4: 5, 5: 10 }
}

// ─────────────────────────────────────────────────────────────
// Report Service
// ─────────────────────────────────────────────────────────────

export const reportService = {

  // ── 1. REPORTE DE CITAS POR ESTADO ───────────────────────────
  // Enunciado: Total por cada estado + filtros fecha, profesional, categoría
  async citasPorEstado(filtros: {
    dateFrom?: string;
    dateTo?: string;
    professionalId?: number;
    categoryId?: number;
  }): Promise<ReporteCitasPorEstado> {

    const where: any = {};

    if (filtros.dateFrom || filtros.dateTo) {
      where.appointmentDate = {};
      if (filtros.dateFrom) where.appointmentDate.gte = new Date(filtros.dateFrom);
      if (filtros.dateTo) {
        const hasta = new Date(filtros.dateTo);
        hasta.setHours(23, 59, 59, 999);
        where.appointmentDate.lte = hasta;
      }
    }

    if (filtros.professionalId) {
      where.idProfessional = Number(filtros.professionalId);
    }

    if (filtros.categoryId) {
      where.service = { categoryId: Number(filtros.categoryId) };
    }

    // groupBy status
    const grupos = await prisma.appointment.groupBy({
      by: ["status"],
      where,
      _count: { status: true },
    });

    // Inicializar todos los estados en 0
    const resumen: Record<AppointmentStatus, number> = {
      PENDING: 0,
      ACCEPTED: 0,
      REJECTED: 0,
      CANCELLED: 0,
      COMPLETED: 0,
    };

    for (const g of grupos) {
      resumen[g.status] = g._count.status;
    }

    const total = Object.values(resumen).reduce((a, b) => a + b, 0);

    return { resumen, total, filtros };
  },

  // ── 2. REPORTE DE CITAS POR PROFESIONAL ──────────────────────
  // Enunciado: Profesional + cantidad de citas completadas
  // Admin: todos | Profesional: solo el suyo
  async citasPorProfesional(filtros: {
    professionalId?: number; // si viene = solo ese profesional
    dateFrom?: string;
    dateTo?: string;
  }): Promise<FilaReporteProfesional[]> {

    const where: any = {};

    if (filtros.professionalId) {
      where.idProfessional = Number(filtros.professionalId);
    }

    if (filtros.dateFrom || filtros.dateTo) {
      where.appointmentDate = {};
      if (filtros.dateFrom) where.appointmentDate.gte = new Date(filtros.dateFrom);
      if (filtros.dateTo) {
        const hasta = new Date(filtros.dateTo);
        hasta.setHours(23, 59, 59, 999);
        where.appointmentDate.lte = hasta;
      }
    }

    // Traer todas las citas con el profesional y su usuario
    const citas = await prisma.appointment.findMany({
      where,
      select: {
        idProfessional: true,
        status: true,
        totalPrice: true,
        professional: {
          select: {
            id: true,
            user: { select: { name: true } },
          },
        },
      },
    });

    // Agrupar en memoria por profesional
    const mapa = new Map<number, FilaReporteProfesional>();

    for (const cita of citas) {
      const profId = cita.idProfessional;
      const profName = cita.professional.user.name;

      if (!mapa.has(profId)) {
        mapa.set(profId, {
          professionalId: profId,
          professionalName: profName,
          totalCitas: 0,
          citasCompletadas: 0,
          citasCanceladas: 0,
          citasAceptadas: 0,
          citasPendientes: 0,
          citasRechazadas: 0,
          ingresoEstimado: 0,
        });
      }

      const fila = mapa.get(profId)!;
      fila.totalCitas++;

      switch (cita.status) {
        case "COMPLETED":
          fila.citasCompletadas++;
          fila.ingresoEstimado += Number(cita.totalPrice);
          break;
        case "CANCELLED": fila.citasCanceladas++; break;
        case "ACCEPTED":  fila.citasAceptadas++;  break;
        case "PENDING":   fila.citasPendientes++; break;
        case "REJECTED":  fila.citasRechazadas++; break;
      }
    }

    return Array.from(mapa.values()).sort(
      (a, b) => b.citasCompletadas - a.citasCompletadas
    );
  },

  // ── 3. REPORTE DE CALIFICACIONES ────────────────────────────
  // Enunciado: Profesional + promedio de calificación + cantidad de reseñas
  async calificaciones(filtros: {
    professionalId?: number;
  }): Promise<FilaReporteCalificaciones[]> {

    const where: any = {};
    if (filtros.professionalId) {
      where.idProfessional = Number(filtros.professionalId);
    }

    const resenas = await prisma.review.findMany({
      where,
      select: {
        idProfessional: true,
        rating: true,
        professional: {
          select: {
            id: true,
            user: { select: { name: true } },
          },
        },
      },
    });

    // Agrupar por profesional
    const mapa = new Map<number, {
      professionalId: number;
      professionalName: string;
      ratings: number[];
    }>();

    for (const r of resenas) {
      const profId = r.idProfessional;
      if (!mapa.has(profId)) {
        mapa.set(profId, {
          professionalId: profId,
          professionalName: r.professional.user.name,
          ratings: [],
        });
      }
      mapa.get(profId)!.ratings.push(r.rating);
    }

    // Si no hay filtro por profesional, incluir todos los profesionales
    // (incluso los que no tienen reseñas) para el admin
    if (!filtros.professionalId) {
      const todos = await prisma.professionalProfile.findMany({
        select: { id: true, user: { select: { name: true } } },
      });

      for (const prof of todos) {
        if (!mapa.has(prof.id)) {
          mapa.set(prof.id, {
            professionalId: prof.id,
            professionalName: prof.user.name,
            ratings: [],
          });
        }
      }
    }

    return Array.from(mapa.values())
      .map(({ professionalId, professionalName, ratings }) => {
        const totalResenas = ratings.length;
        const promedioCalificacion =
          totalResenas > 0
            ? Math.round((ratings.reduce((a, b) => a + b, 0) / totalResenas) * 10) / 10
            : 0;

        // Distribución 1–5
        const distribucion: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        for (const r of ratings) {
          if (r >= 1 && r <= 5) distribucion[r]++;
        }

        return { professionalId, professionalName, totalResenas, promedioCalificacion, distribucion };
      })
      .sort((a, b) => b.promedioCalificacion - a.promedioCalificacion);
  },
};