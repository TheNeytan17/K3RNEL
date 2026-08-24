// professionalProfile.service.ts 
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { ApiPaginatedResponse, ApiResponse } from '../models/api-response.model';
import { ProfessionalProfile, ProfessionalProfileCreateDto, ProfessionalProfileUpdateDto } from '../models/professionalProfile.model';

@Injectable({ providedIn: 'root' })
export class ProfessionalProfileService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/professional`;

  listar() {
    return this.http.get<ApiPaginatedResponse<ProfessionalProfile>>(this.apiUrl);
  }

  listarActivos() {
    return this.http.get<ApiPaginatedResponse<ProfessionalProfile>>(`${this.apiUrl}/active`);
  }

  obtenerPorId(id: number) {
    return this.http.get<ApiResponse<ProfessionalProfile>>(`${this.apiUrl}/${id}`);
  }

  toggleState(id: number) {
    return this.http.put<ApiResponse<ProfessionalProfile>>(`${this.apiUrl}/${id}/state`, {});
  }

  getImageUrl(imageName: string): string {
    return `${environment.imageUrl}/download/${imageName}`;
  }

  create(data: ProfessionalProfileCreateDto) {
    return this.http.post<ApiResponse<ProfessionalProfile>>(this.apiUrl, data);
  }

  update(id: number, data: ProfessionalProfileUpdateDto) {
    return this.http.put<ApiResponse<ProfessionalProfile>>(`${this.apiUrl}/${id}`, data);
  }
}