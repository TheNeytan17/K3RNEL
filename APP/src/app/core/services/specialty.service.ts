// core/services/specialty.ts 
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { ApiPaginatedResponse, ApiResponse } from '../models/api-response.model';
import { Specialty } from '../models/specialty.model';

@Injectable({ providedIn: 'root' })
export class SpecialtyService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/specialties`;

  listar() {
    return this.http.get<ApiPaginatedResponse<Specialty>>(this.apiUrl);
  }
  
  listarActivos() {
    return this.http.get<ApiPaginatedResponse<Specialty>>(`${this.apiUrl}/active`);
  }

  obtenerPorId(id: number) {
    return this.http.get<ApiResponse<Specialty>>(`${this.apiUrl}/${id}`);
  }

  toggleState(id: number) {
    return this.http.put<ApiResponse<Specialty>>(`${this.apiUrl}/${id}/state`, {});
  }
} 