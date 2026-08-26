// implant.service.ts
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { ApiPaginatedResponse, ApiResponse } from '../models/api-response.model';
import { Implant } from '../models/Implant.model';

@Injectable({ providedIn: 'root' })
export class ImplantService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/implant`;

  listar() {
    return this.http.get<ApiPaginatedResponse<Implant>>(this.apiUrl);
  }

  listarActivos() {
    return this.http.get<ApiPaginatedResponse<Implant>>(`${this.apiUrl}/active`);
  }

  obtenerPorId(id: number) {
    return this.http.get<ApiResponse<Implant>>(`${this.apiUrl}/${id}`);
  }

  toggleState(id: number) {
    return this.http.put<ApiResponse<Implant>>(`${this.apiUrl}/${id}/state`, {});
  }
}
