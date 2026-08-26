// user.service.ts 
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';
import { ApiPaginatedResponse, ApiResponse } from '../models/api-response.model';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/user`;

  listar() {
    return this.http.get<ApiPaginatedResponse<User>>(this.apiUrl);
  }

  obtenerPorId(id: number) {
    return this.http.get<ApiResponse<User>>(`${this.apiUrl}/${id}`);
  }

  toggleState(id: number) {
    return this.http.put<ApiResponse<User>>(`${this.apiUrl}/${id}/state`, {});
  }

  // Edición administrativa: solo ADMIN (el API lo valida en el servidor).
  actualizarUsuario(id: number, data: Partial<Pick<User, 'name' | 'phone' | 'role' | 'state'>>) {
    return this.http.put<ApiResponse<User>>(`${this.apiUrl}/${id}`, data);
  }

  actualizarPerfil(data: Pick<User, 'name' | 'phone'>) {
    return this.http.put<ApiResponse<User>>(`${this.apiUrl}/perfil`, data);
  }

  cambiarPassword(data: { currentPassword: string; newPassword: string }) {
    return this.http.put<ApiResponse<null>>(`${this.apiUrl}/perfil/password`, data);
  }
} 