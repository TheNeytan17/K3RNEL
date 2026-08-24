import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';
import { Review } from '../models/review.model';

export interface CrearResenaPayload {
  idAppointment: number;
  rating: number;
  comment?: string;
}

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/review`;

  /** El cliente califica una cita COMPLETADA propia */
  crear(payload: CrearResenaPayload): Observable<{ success: boolean; data: Review }> {
    return this.http.post<{ success: boolean; data: Review }>(
      this.base,
      payload,
    );
  }

  listarPorProfesional(idProfessional: number): Observable<{ success: boolean; data: Review[] }> {
    return this.http.get<{ success: boolean; data: Review[] }>(
      `${this.base}/profesional/${idProfessional}`,
    );
  }
}
