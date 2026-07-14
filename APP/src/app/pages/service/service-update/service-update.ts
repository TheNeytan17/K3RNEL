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


@Component({
  selector: 'app-service-edit-page',
  standalone: true,
  imports: [ServiceForm],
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
      this.error.set('El identificador del videojuego no es válido')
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
        this.service.set(service.data ?? null)
        this.professionals.set(professionalProfile.data ?? [])
      },
      error: () => {
        this.error.set('No se pudo cargar la información del videojuego')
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
          this.error.set('Cant save the service data')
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