// core/services/videojuego.ts 
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { ApiPaginatedResponse, ApiResponse } from '../models/api-response.model';
import { Appointment, AppointmentCreateDto, AppointmentUpdateDto } from '../models/appointment.model';

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/appointment`;

  listar(page: number = 1, limit: number = 6) {
    return this.http.get<ApiPaginatedResponse<Appointment>>(this.apiUrl, {
      params: { page, limit }
    });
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

  update(id: number, data: AppointmentUpdateDto) {
    return this.http.put<ApiResponse<Appointment>>(`${this.apiUrl}/${id}`, data);
  }

  getImageUrl(imageName: string): string {
    return `${environment.imageUrl}/download/${imageName}`;
  }
} 