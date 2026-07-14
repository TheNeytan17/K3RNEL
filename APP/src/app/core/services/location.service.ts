import { Injectable, inject } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { Observable, map, of } from 'rxjs'

export interface LocationOption {
  id: string
  name: string
}

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly http = inject(HttpClient)
  private readonly baseUrl = 'https://ubicaciones.paginasweb.cr'

  getProvincias(): Observable<LocationOption[]> {
    return this.http
      .get<Record<string, string>>(`${this.baseUrl}/provincias.json`)
      .pipe(map((data) => this.toOptions(data)))
  }

  getCantones(provinciaId: string): Observable<LocationOption[]> {
    if (!provinciaId) return of([])
    return this.http
      .get<Record<string, string>>(`${this.baseUrl}/provincia/${provinciaId}/cantones.json`)
      .pipe(map((data) => this.toOptions(data)))
  }

  getDistritos(provinciaId: string, cantonId: string): Observable<LocationOption[]> {
    if (!provinciaId || !cantonId) return of([])
    return this.http
      .get<Record<string, string>>(
        `${this.baseUrl}/provincia/${provinciaId}/canton/${cantonId}/distritos.json`
      )
      .pipe(map((data) => this.toOptions(data)))
  }

  private toOptions(data: Record<string, string>): LocationOption[] {
    return Object.entries(data).map(([id, name]) => ({ id, name }))
  }
}