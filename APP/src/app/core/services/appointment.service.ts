// core/services/videojuego.ts 
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { Observable } from 'rxjs';
import { ApiPaginatedResponse, ApiResponse } from '../models/api-response.model';
import { Appointment, AppointmentCreateDto, AppointmentUpdateDto } from '../models/appointment.model';

export interface AppointmentStatusHistory {
  id: number;
  idAppointment: number;
  previousStatus: string | null;
  newStatus: string;
  comment?: string;
  changedAt: string;
}

export interface AppointmentListResponse {
  success: boolean;
  meta: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  data: Appointment[];
}

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/appointment`;

  listar(page: number = 1, limit: number = 6) {
    return this.http.get<ApiPaginatedResponse<Appointment>>(this.apiUrl, {
      params: { page, limit }
    });
  }

  listarMiAgenda(page: number = 1, limit: number = 10): Observable<AppointmentListResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<AppointmentListResponse>(`${this.apiUrl}/mi-agenda`, { params });
  }

  obtenerPorId(id: number) {
    return this.http.get<ApiResponse<Appointment>>(`${this.apiUrl}/${id}`);
  }

  toggleState(id: number) {
    return this.http.put<ApiResponse<Appointment>>(`${this.apiUrl}/${id}/state`, {});
  }

  create(data: AppointmentCreateDto) {
    return this.http.post<ApiResponse<Appointment>>(this.apiUrl, data);
  }

  transicionar(id: number, action: 'accept' | 'reject' | 'cancel' | 'complete', comment?: string): Observable<ApiResponse<Appointment>> {
    return this.http.patch<ApiResponse<Appointment>>(`${this.apiUrl}/${id}/transition`, {
      action,
      comment,
    });
  }

  aceptar(id: number): Observable<ApiResponse<Appointment>> {
    return this.transicionar(id, 'accept');
  }

  /**
   * Rechazar cita (PENDING → REJECTED)
   */
  rechazar(id: number, motivo?: string): Observable<ApiResponse<Appointment>> {
    return this.transicionar(id, 'reject', motivo);
  }

  /**
   * Cancelar cita (PENDING|ACCEPTED → CANCELLED)
   */
  cancelar(id: number, motivo?: string): Observable<ApiResponse<Appointment>> {
    return this.transicionar(id, 'cancel', motivo);
  }

  /**
   * Completar cita (ACCEPTED → COMPLETED)
   */
  completar(id: number): Observable<ApiResponse<Appointment>> {
    return this.transicionar(id, 'complete');
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      PENDING: '#C8FF17', // primary green
      ACCEPTED: '#22C55E', // green success
      REJECTED: '#EF4444', // red danger
      CANCELLED: '#6B7280', // gray
      COMPLETED: '#00E5FF', // cyan secondary
    };
    return colors[status] || '#97A0AA';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      PENDING: 'Pendiente',
      ACCEPTED: 'Aceptada',
      REJECTED: 'Rechazada',
      CANCELLED: 'Cancelada',
      COMPLETED: 'Completada',
    };
    return labels[status] || status;
  }

  update(id: number, data: AppointmentUpdateDto) {
    return this.http.put<ApiResponse<Appointment>>(`${this.apiUrl}/${id}`, data);
  }

  getImageUrl(imageName: string): string {
    return `${environment.imageUrl}/download/${imageName}`;
  }
} 