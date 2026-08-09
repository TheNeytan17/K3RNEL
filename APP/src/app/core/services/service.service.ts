// core/services/videojuego.ts 
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { ApiPaginatedResponse, ApiResponse } from '../models/api-response.model';
import { Service, ServiceCreateDto, ServiceUpdateDto } from '../models/service.model';

@Injectable({ providedIn: 'root' })
export class ServiceService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/service`;

  listar() {
    return this.http.get<ApiPaginatedResponse<Service>>(this.apiUrl);
  }

  listarActivos() {
    return this.http.get<ApiPaginatedResponse<Service>>(`${this.apiUrl}/active`);
  }

  obtenerPorId(id: number) {
    return this.http.get<ApiResponse<Service>>(`${this.apiUrl}/${id}`);
  }

  toggleState(id: number) {
    return this.http.put<ApiResponse<Service>>(`${this.apiUrl}/${id}/state`, {});
  }

  create(data: ServiceCreateDto) {
    return this.http.post<ApiResponse<Service>>(this.apiUrl, data);
  }

  update(id: number, data: ServiceUpdateDto) {
    return this.http.put<ApiResponse<Service>>(`${this.apiUrl}/${id}`, data);
  }
} 