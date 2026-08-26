import { Component, inject, signal } from '@angular/core'
import { ActivatedRoute, Router } from '@angular/router'

import { AppointmentCreateDto, AppointmentUpdateDto } from '../../../core/models/appointment.model'
import { AppointmentService } from '../../../core/services/appointment.service'
import { AppointmentForm } from '../../../shared/components/appointment-form/appointment-form'

import { ProfessionalProfileService } from '../../../core/services/professionalProfile.service'

import { forkJoin } from 'rxjs/internal/observable/forkJoin'

import { Category } from '../../../core/models/category.model'
import { Specialty } from '../../../core/models/specialty.model'
import { ProfessionalProfile } from '../../../core/models/professionalProfile.model'
import { Service } from '../../../core/models/service.model'
import { AuthService } from '../../../core/services/auth.service'
import { ServiceService } from '../../../core/services/service.service'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'
import { MatIconModule } from '@angular/material/icon'

@Component({
  selector: 'app-appointment-create-page',
  imports: [AppointmentForm, TranslocoModule, MatIconModule],
  templateUrl: './appointment-create.html',
  styleUrl: './appointment-create.scss',
})
export class AppointmentCreatePage {

  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)
  private readonly appointmentService = inject(AppointmentService)
  private readonly serviceService = inject(ServiceService)
  private readonly authService = inject(AuthService)
  private readonly transloco = inject(TranslocoService)

  /** Logged-in user, sourced from AuthService session state. */
  readonly usuario = this.authService.usuario

  service = signal<Service[]>([])

  saving = signal(false)
  error = signal<string | null>(null)
  loading = signal(false)

  /** Ids de implantes heredados del loadout de cyberware (?implants=1,5,9). */
  readonly implantIds = signal<number[]>([])

  constructor() {
    this.implantIds.set(this.leerImplantIdsDeQuery())
    this.cargarDatosFormulario()
  }

  /**
   * Lee ?implants= del snapshot de la ruta y lo normaliza a enteros
   * positivos únicos, preservando el orden de selección del usuario.
   */
  private leerImplantIdsDeQuery(): number[] {
    const raw = this.route.snapshot.queryParamMap.get('implants') ?? ''

    const ids = raw
      .split(',')
      .map(valor => Number(valor))
      .filter(numero => Number.isInteger(numero) && numero > 0)

    return [...new Set(ids)]
  }
  cargarDatosFormulario() {
    this.loading.set(true)
    this.error.set(null)
    //forkJoin agrupa todo y devuelve todos los resultados juntos
    forkJoin({
      service: this.serviceService.listarActivos(),
    }).subscribe({
      next: ({ service }) => {
        this.service.set(service.data ?? [])
      },
      error: () => {
        this.error.set(this.transloco.translate('appointment.create.loadError'))
      },
      complete: () => {
        this.loading.set(false)
      },
    })
  }


  /**
   * Destino posterior a la cita: los clientes van a su historial
   * (/appointment/history); el listado general es solo para ADMIN.
   */
  private destinoPostCita(): string {
    return this.authService.usuario()?.role === 'USER'
      ? '/appointment/history'
      : '/appointment';
  }

  guardar(data: AppointmentCreateDto | AppointmentUpdateDto): void {
    this.saving.set(true)
    this.error.set(null)

    this.appointmentService
      .create(data as AppointmentCreateDto)
      .subscribe({
        next: () => {
          // ── Navegar según rol, no de vuelta al form ──
          this.router.navigate([this.destinoPostCita()])
        },
        error: () => {
          this.error.set(this.transloco.translate('appointment.create.submitError'))
          this.saving.set(false)
        },
        complete: () => {
          this.saving.set(false)
        },
      })
  }

  cancelar(): void {
    this.router.navigate([this.destinoPostCita()])
  }
}