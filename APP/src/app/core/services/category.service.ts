// core/services/videojuego.ts 
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { ApiPaginatedResponse, ApiResponse } from '../models/api-response.model';
import { Category } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/category`;

  listar() {
    return this.http.get<ApiPaginatedResponse<Category>>(this.apiUrl);
  }

  listarActivos() {
    return this.http.get<ApiPaginatedResponse<Category>>(`${this.apiUrl}/active`);
  }

  obtenerPorId(id: number) {
    return this.http.get<ApiResponse<Category>>(`${this.apiUrl}/${id}`);
  }

  toggleState(id: number) {
    return this.http.put<ApiResponse<Category>>(`${this.apiUrl}/${id}/state`, {});
  }
} 