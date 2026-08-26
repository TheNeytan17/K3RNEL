import { Component, inject, signal } from '@angular/core'
import { ActivatedRoute, Router } from '@angular/router'
import { forkJoin } from 'rxjs'
import { Service, ServiceCreateDto, ServiceUpdateDto } from '../../../core/models/service.model'

import { ServiceService } from '../../../core/services/service.service'
import { CategoryService } from '../../../core/services/category.service'
import { SpecialtyService } from '../../../core/services/specialty.service'
import { ProfessionalProfileService } from '../../../core/services/professionalProfile.service'

import { ServiceForm } from '../../../shared/components/service-form/service-form'
import { Specialty } from '../../../core/models/specialty.model'
import { Category } from '../../../core/models/category.model'
import { ProfessionalProfile } from '../../../core/models/professionalProfile.model'
import { AuthService } from '../../../core/services/auth.service'
import { NotificationService } from '../../../core/services/notification.service'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'


@Component({
  selector: 'app-service-edit-page',
  standalone: true,
  imports: [ServiceForm, TranslocoModule],
  templateUrl: './service-update.html',
  styleUrls: ['./service-update.scss'],
})
export class ServiceUpdatePage {
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly ServiceService = inject(ServiceService)
  private readonly categoryService = inject(CategoryService)
  private readonly specialtyService = inject(SpecialtyService)
  private readonly professionalProfileService = inject(ProfessionalProfileService)
  private readonly auth = inject(AuthService)
  private readonly notificaciones = inject(NotificationService)
  private readonly transloco = inject(TranslocoService)

  categories = signal<Category[]>([])
  specialties = signal<Specialty[]>([])
  professionals = signal<ProfessionalProfile[]>([])

  service = signal<Service | null>(null)
  loading = signal(true)
  saving = signal(false)
  error = signal<string | null>(null)
  private readonly id = Number(this.route.snapshot.paramMap.get('id'))

  constructor() {
    this.cargarDatosFormulario()
  }

  cargarDatosFormulario() {
    if (!this.id) {
      this.error.set(this.transloco.translate('service.detail.error.invalidId'))
      this.loading.set(false)
      return
    }
    this.loading.set(true)
    this.error.set(null)
    forkJoin({
      categories: this.categoryService.listar(),
      specialties: this.specialtyService.listar(),
      service: this.ServiceService.obtenerPorId(this.id),
      professionalProfile: this.professionalProfileService.listar(),
    }).subscribe({
      next: ({ categories, specialties, service, professionalProfile }) => {
        this.categories.set(categories.data ?? [])
        this.specialties.set(specialties.data ?? [])
        this.professionals.set(professionalProfile.data ?? [])

        const data = service.data ?? null

        // ── OWNER CHECK (roleGuard solo valida el rol) ──────────
        // Un PROFESSIONAL solo puede editar servicios de su propio perfil;
        // cualquier otro caso redirige sin renderizar datos del servicio.
        const esPropietario =
          data?.professionalProfile?.idUser === this.auth.usuario()?.id

        if (this.auth.isProfesional() && !esPropietario) {
          this.loading.set(false)
          this.notificaciones.warning(
            this.transloco.translate('service.update.notOwner'),
          )
          void this.router.navigate(['/service'])
          return
        }

        this.service.set(data)
      },
      error: () => {
        this.error.set(this.transloco.translate('service.detail.error.loadFailed'))
      },
      complete: () => {
        this.loading.set(false)
      },
    })
  }

  guardar(data: ServiceCreateDto | ServiceUpdateDto) {
    if (!this.id) return
    this.saving.set(true)
    this.error.set(null)
    console.log("Data: ", data)
    this.ServiceService
      .update(this.id, data as ServiceUpdateDto)
      .subscribe({
        next: () => {
          this.router.navigate(['/service/', this.id])
        },
        error: () => {
          this.error.set(this.transloco.translate('service.update.saveFailed'))
        },
        complete: () => {
          this.saving.set(false)
        },
      })
  }
  
  cancelar() {
    this.router.navigate(['/service'])
  }
}