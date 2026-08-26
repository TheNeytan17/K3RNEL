import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core'
import { CommonModule } from '@angular/common'
import {
  FormField,
  form,
  required,
  min,
  minLength,
  maxLength,
  validate,
  pattern,
  disabled
} from '@angular/forms/signals'

import { MatCardModule } from '@angular/material/card'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatInputModule } from '@angular/material/input'
import { MatSelectModule } from '@angular/material/select'
import { MatCheckboxModule } from '@angular/material/checkbox'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'

import {
  Service,
  ServiceCreateDto,
  ServiceFormModel,
  ServiceUpdateDto,
} from '../../../core/models/service.model'

import { User } from '../../../core/models/user.model'
import { ServiceService } from '../../../core/services/service.service'
import { AuthService } from '../../../core/services/auth.service'
import { Specialty } from '../../../core/models/specialty.model'
import { Category } from '../../../core/models/category.model'
import { ProfessionalProfile } from '../../../core/models/professionalProfile.model'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'

@Component({
  selector: 'app-service-form',
  standalone: true,
  imports: [
    CommonModule,
    FormField,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule,
  ],
  templateUrl: './service-form.html',
  styleUrl: './service-form.scss',
})
export class ServiceForm {
  private readonly serviceService = inject(ServiceService)
  private readonly transloco = inject(TranslocoService)
  private readonly auth = inject(AuthService)

  service = input<Service | null>(null)
  specialties = input<Specialty[]>([])
  categories = input<Category[]>([])
  professionals = input<ProfessionalProfile[]>([])

  user = input<User | null>(null)
  saving = input<boolean>(false)

  guardar = output<ServiceCreateDto | ServiceUpdateDto>()
  cancelar = output<void>()

  serviceModel = signal<ServiceFormModel>({
    idProfessional: 0,
    name: '',
    description: '',
    basePrice: 0,
    estimatedDuration: 0,
    mode: 'PRESENTIAL',
    categoryId: 0,
    specialties: [],
  })

  // Validation messages are resolved lazily at validation time so they
  // follow the active Transloco language.
  serviceForm = form(this.serviceModel, (path) => {
    //IdProfessional
    //Un PROFESSIONAL no puede cambiar el profesional asignado.
    disabled(path.idProfessional, () => this.profesionalBloqueado())
    required(path.idProfessional, {
      message: () => this.transloco.translate('validation.required')
    })
    //Name
    required(path.name, {
      message: () => this.transloco.translate('validation.required')
    })
    minLength(path.name, 3, {
      message: () => this.transloco.translate('validation.minLength', { n: 3 })
    })
    maxLength(path.name, 120, {
      message: () => this.transloco.translate('validation.maxLength', { n: 120 })
    })
    pattern(path.name, /^[a-zA-ZÁÉÍÓÚáéíóúÑñ0-9\s:'\-&.]+$/, {
      message: () => this.transloco.translate('validation.patternText')
    })
    validate(path.name, (ctx) => {
      const name = ctx.value().trim()
      if (name.length > 0 && name === name.toUpperCase()) {
        return {
          kind: 'nombreMayusculas',
          message: this.transloco.translate('validation.noAllCaps')
        }
      }
      return undefined
    })

    //Description
    if (path.description !== undefined && path.description !== null) {
      //Description
      required(path.description, {
        message: () => this.transloco.translate('validation.required')
      })
      minLength(path.description, 20, {
        message: () => this.transloco.translate('validation.minLength', { n: 20 })
      })
      maxLength(path.description, 500, {
        message: () => this.transloco.translate('validation.maxLength', { n: 500 })
      })
      validate(path.description, (ctx) => {
        const description = ctx.value().trim()
        if (description.length > 0 && description.split(/\s+/).length < 5) {
          return {
            kind: 'descriptionShort',
            message: this.transloco.translate('validation.minWords', { n: 5 })
          }
        }
        return undefined
      })
    }

    //Base Price
    required(path.basePrice, {
      message: () => this.transloco.translate('validation.required')
    })
    min(path.basePrice, 0, {
      message: () => this.transloco.translate('validation.notNegative')
    })
    validate(path.basePrice, (ctx) => {
      const basePrice = Number(ctx.value())
      if (!Number.isInteger(basePrice)) {
        return {
          kind: 'basePriceNotInteger',
          message: this.transloco.translate('validation.integer')
        }
      }
      return undefined
    })

    //Estimated Duration
    required(path.estimatedDuration, {
      message: () => this.transloco.translate('validation.required')
    })
    min(path.estimatedDuration, 0, {
      message: () => this.transloco.translate('validation.notNegative')
    })
    validate(path.estimatedDuration, (ctx) => {
      const estimatedDuration = Number(ctx.value())
      if (!Number.isInteger(estimatedDuration)) {
        return {
          kind: 'estimatedDurationNotInteger',
          message: this.transloco.translate('validation.integer')
        }
      }
      return undefined
    })

    //Mode
    required(path.mode, {
      message: () => this.transloco.translate('validation.required')
    })

    validate(path.mode, (ctx) => {
      const mode = ctx.value()
      if (!{ PRESENTIAL: true, VIRTUAL: true, HYBRID: true }[mode]) {
        return {
          kind: 'modeInvalid',
          message: this.transloco.translate('validation.mode')
        }
      }
      return undefined
    })

    //Category
    required(path.categoryId, {
      message: () => this.transloco.translate('validation.required')
    })

    //Specialties
    validate(path.specialties, (ctx) => {
      const specialties = ctx.value()

      if (!specialties || specialties.length === 0) {
        return {
          kind: 'RequiredSpecialties',
          message: this.transloco.translate('service.form.specialtiesRequired')
        }
      }
      return undefined
    })


  })

  isEdit = computed(() => this.service() !== null)

  isSubmitting = computed(() => this.saving())

  /**
   * Un PROFESSIONAL no puede elegir el profesional asignado: el backend
   * fuerza su propio perfil (resuelto por JWT), así que la UI preselecciona
   * y deshabilita el selector para reflejar exactamente esa regla.
   */
  readonly profesionalBloqueado = computed(() => this.auth.isProfesional())

  readonly perfilPropioId = computed(() => {
    if (!this.auth.isProfesional()) return null
    const userId = this.auth.usuario()?.id
    const propio = this.professionals().find((p) => p.idUser === userId)
    return propio?.id ?? null
  })

  private aplicarBloqueoProfesional(model: ServiceFormModel): ServiceFormModel {
    const propio = this.perfilPropioId()
    return propio !== null ? { ...model, idProfessional: propio } : model
  }

  constructor() {
    effect(() => {
      const service = this.service()
      if (!service) {
        this.resetForm()
        return
      }

      const mappedSpecialties = service.specialties.map((item) => ({
        specialtyId: Number(item.specialtyId)
      }))

      console.log('Mapped Specialties:', mappedSpecialties)

      this.serviceModel.set(this.aplicarBloqueoProfesional({
        idProfessional: service.idProfessional ?? 0,
        name: service.name ?? '',
        description: service.description ?? '',
        basePrice: service.basePrice ?? 0,
        estimatedDuration: service.estimatedDuration ?? 0,
        mode: service.mode ?? '',
        categoryId: service.categoryId ?? 0,
        specialties: mappedSpecialties || [],
      }))
    })

    // El listado de profesionales llega de forma asíncrona: cuando aparece el
    // perfil propio, se fija como valor del selector bloqueado.
    effect(() => {
      const propio = this.perfilPropioId()
      if (propio === null || !this.profesionalBloqueado()) return
      this.serviceModel.update((model) =>
        model.idProfessional === propio ? model : { ...model, idProfessional: propio }
      )
    })
  }

  private resetForm() {
    this.serviceModel.set(this.aplicarBloqueoProfesional({
      idProfessional: 0,
      name: '',
      description: '',
      basePrice: 0,
      estimatedDuration: 0,
      mode: 'PRESENTIAL',
      categoryId: 0,
      specialties: [],
    }))
  }

  compareSpecialties(o1: any, o2: any): boolean {
    if (!o1 || !o2) return false;
    const id1 = typeof o1 === 'object' ? (o1.specialtyId ?? o1.id ?? o1.idSpecialty) : o1;
    const id2 = typeof o2 === 'object' ? (o2.specialtyId ?? o2.id ?? o2.idSpecialty) : o2;
    return Number(id1) === Number(id2);
  }


  submit() {
    if (this.isSubmitting()) return

    this.marcarCamposComoTocados()
    if (this.formularioInvalido()) return

    this.emitirGuardar()
  }

  isSpecialtySelected(id: number): boolean {
    return this.serviceModel().specialties.some(
      (item) => item.specialtyId === id
    )
  }

  private marcarCamposComoTocados() {
    this.serviceForm.name().markAsTouched()
    this.serviceForm.description().markAsTouched()
    this.serviceForm.basePrice().markAsTouched()
    this.serviceForm.mode().markAsTouched()
    this.serviceForm.categoryId().markAsTouched()
    this.serviceForm.specialties().markAsTouched()
  }

  private formularioInvalido(): boolean {
    return (
      this.serviceForm.name().invalid() ||
      this.serviceForm.description().invalid() ||
      this.serviceForm.basePrice().invalid() ||
      this.serviceForm.mode().invalid() ||
      this.serviceForm.categoryId().invalid() ||
      this.serviceForm.specialties().invalid()
    )
  }

  private emitirGuardar() {
    const dto = this.buildDto()
    console.log('JSON enviado al API:', dto)
    this.guardar.emit(dto)
  }

  private buildDto(): ServiceCreateDto | ServiceUpdateDto {
    const value = this.serviceModel()
    return {
      idProfessional: value.idProfessional,
      name: value.name.trim(),
      description: value.description.trim(),
      basePrice: Number(value.basePrice),
      estimatedDuration: Number(value.estimatedDuration),
      mode: value.mode,
      categoryId: value.categoryId,
      specialties: value.specialties.map((item: any) => {
        // Extrae el ID de forma segura sin importar la estructura del objeto
        const id = typeof item === 'object' && item !== null
          ? (item.specialtyId)
          : item;

        return {
          specialtyId: Number(id) || 0
        };
      }),
    }
  }

  getSpecialtyName(item: any): string {
    if (!item) return '';

    // Extraemos específicamente 'specialtyId' del objeto
    const targetId = typeof item === 'object' && item !== null
      ? item.specialtyId
      : item;

    const match = this.specialties().find(s => Number(s.id) === Number(targetId));
    return match ? match.name : this.transloco.translate('service.form.specialtyFallback', { id: targetId });
  }
}