import { Component, inject, signal } from '@angular/core'
import { Router } from '@angular/router'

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

@Component({
  selector: 'app-appointment-create-page',
  standalone: true,
  imports: [AppointmentForm],
  templateUrl: './appointment-create.html',
})
export class AppointmentCreatePage {

  private readonly router = inject(Router)
  private readonly appointmentService = inject(AppointmentService)
  private readonly serviceService = inject(ServiceService)
  private readonly authService = inject(AuthService)

  /** Logged-in user, sourced from AuthService session state. */
  readonly usuario = this.authService.usuario

  service = signal<Service[]>([])

  saving = signal(false)
  error = signal<string | null>(null)
  loading = signal(false)

  constructor() {
    this.cargarDatosFormulario()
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
        this.error.set('No se pudieron cargar los datos del formulario')
      },
      complete: () => {
        this.loading.set(false)
      },
    })
  }


  guardar(data: AppointmentCreateDto | AppointmentUpdateDto): void {
    this.saving.set(true)
    this.error.set(null)

    this.appointmentService
      .create(data as AppointmentCreateDto)
      .subscribe({
        next: () => {
          // ── Navegar al LISTADO, no de vuelta al form ──
          this.router.navigate(['appointment'])
        },
        error: () => {
          this.error.set('Could not register the service. Please try again.')
          this.saving.set(false)
        },
        complete: () => {
          this.saving.set(false)
        },
      })
  }

  cancelar(): void {
    this.router.navigate(['/appointment'])
  }
}