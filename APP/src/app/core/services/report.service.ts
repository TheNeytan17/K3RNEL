import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';
import { ReporteCitasPorEstado, FilaReporteProfesional, FilaReporteCalificaciones } from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/report`;

  citasPorEstado(filtros: {
    dateFrom?: string;
    dateTo?: string;
    professionalId?: number;
    categoryId?: number;
  } = {}): Observable<{ success: boolean; data: ReporteCitasPorEstado }> {
    let params = new HttpParams();
    if (filtros.dateFrom)      params = params.set('dateFrom', filtros.dateFrom);
    if (filtros.dateTo)        params = params.set('dateTo', filtros.dateTo);
    if (filtros.professionalId) params = params.set('professionalId', String(filtros.professionalId));
    if (filtros.categoryId)    params = params.set('categoryId', String(filtros.categoryId));
    return this.http.get<{ success: boolean; data: ReporteCitasPorEstado }>(
      `${this.base}/citas-estado`, { params }
    );
  }

  citasPorProfesional(filtros: { dateFrom?: string; dateTo?: string } = {}): Observable<{ success: boolean; data: FilaReporteProfesional[] }> {
    let params = new HttpParams();
    if (filtros.dateFrom) params = params.set('dateFrom', filtros.dateFrom);
    if (filtros.dateTo)   params = params.set('dateTo', filtros.dateTo);
    return this.http.get<{ success: boolean; data: FilaReporteProfesional[] }>(
      `${this.base}/citas-profesional`, { params }
    );
  }

  calificaciones(): Observable<{ success: boolean; data: FilaReporteCalificaciones[] }> {
    return this.http.get<{ success: boolean; data: FilaReporteCalificaciones[] }>(
      `${this.base}/calificaciones`
    );
  }
}