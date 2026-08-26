export interface ReporteCitasPorEstado {
  resumen: {
    PENDING: number;
    ACCEPTED: number;
    REJECTED: number;
    CANCELLED: number;
    COMPLETED: number;
  };
  total: number;
  filtros: Record<string, any>;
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
  distribucion: Record<number, number>;
}
