import { Component, inject, signal } from '@angular/core'
import { Router } from '@angular/router'

import { ServiceCreateDto, ServiceUpdateDto } from '../../../core/models/service.model'
import { ServiceService } from '../../../core/services/service.service'
import { ServiceForm } from '../../../shared/components/service-form/service-form'

import { CategoryService } from '../../../core/services/category.service'
import { SpecialtyService } from '../../../core/services/specialty.service'
import { ProfessionalProfileService } from '../../../core/services/professionalProfile.service'

import { forkJoin } from 'rxjs/internal/observable/forkJoin'

import { Category } from '../../../core/models/category.model'
import { Specialty } from '../../../core/models/specialty.model'
import { ProfessionalProfile } from '../../../core/models/professionalProfile.model'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'

@Component({
  selector: 'app-service-create-page',
  standalone: true,
  imports: [ServiceForm, TranslocoModule],
  templateUrl: './service-create.html',
  styleUrl: './service-create.scss',
})
export class ServiceCreatePage {

  private readonly router = inject(Router)
  private readonly serviceService = inject(ServiceService)
  private readonly categoryService = inject(CategoryService)
  private readonly specialtyService = inject(SpecialtyService)
  private readonly professionalProfileService = inject(ProfessionalProfileService)
  private readonly transloco = inject(TranslocoService)

  categories =  signal<Category[]>([])
  specialties = signal<Specialty[]>([])
  professionals = signal<ProfessionalProfile[]>([])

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
      categories: this.categoryService.listarActivos(),
      specialties: this.specialtyService.listarActivos(),
      professionalProfile: this.professionalProfileService.listarActivos(),
    }).subscribe({
      next: ({ categories, specialties, professionalProfile }) => {
        this.categories.set(categories.data ?? [])
        this.specialties.set(specialties.data ?? [])
        this.professionals.set(professionalProfile.data ?? [])
      },
      error: () => {
        this.error.set(this.transloco.translate('service.create.loadError'))
      },
      complete: () => {
        this.loading.set(false)
      },
    })
  }


  guardar(data: ServiceCreateDto | ServiceUpdateDto): void {
    this.saving.set(true)
    this.error.set(null)

    this.serviceService
      .create(data as ServiceCreateDto)
      .subscribe({
        next: () => {
          // ── Navegar al LISTADO, no de vuelta al form ──
          this.router.navigate(['service'])
        },
        error: () => {
          this.error.set(this.transloco.translate('notifications.service.createError'))
          this.saving.set(false)
        },
        complete: () => {
          this.saving.set(false)
        },
      })
  }

  cancelar(): void {
    this.router.navigate(['/service'])
  }
}