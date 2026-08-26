import { AppointmentStatus } from "../../generated/prisma/enums";

// ─────────────────────────────────────────────────────────────
// Tipos de retorno
// ─────────────────────────────────────────────────────────────

export interface ReporteCitasPorEstado {
  resumen: Record<AppointmentStatus, number>;
  total: number;
  filtros: FiltrosCitasPorEstado;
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
// Tipos de filtro
// ─────────────────────────────────────────────────────────────

export interface FiltrosCitasPorEstado {
  dateFrom?: string;
  dateTo?: string;
  professionalId?: number;
  categoryId?: number;
}

export interface FiltrosCitasProfesional {
  professionalId?: number; // si viene = solo ese profesional
  dateFrom?: string;
  dateTo?: string;
}

export interface FiltrosCalificaciones {
  professionalId?: number;
}
