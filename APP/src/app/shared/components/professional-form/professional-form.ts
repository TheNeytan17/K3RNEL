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
  pattern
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
  ProfessionalProfile,
  ProfessionalProfileCreateDto,
  ProfessionalProfileFormModel,
  ProfessionalProfileUpdateDto
} from '../../../core/models/professionalProfile.model'

import { User } from '../../../core/models/user.model'
import { ImageService } from '../../../core/services/image.service'
import { ProfessionalProfileService } from '../../../core/services/professionalProfile.service'
import { MODE } from '../../../core/models/mode.model'
import { LocationService } from '../../../core/services/location.service'
import { LocationOption } from '../../../core/models/location.model'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'

@Component({
  selector: 'app-professional-form',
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
  templateUrl: './professional-form.html',
  styleUrl: './professional-form.scss',
})
export class ProfessionalForm {
  private readonly imageService = inject(ImageService)
  private readonly locationService = inject(LocationService)
  private readonly professionalProfileService = inject(ProfessionalProfileService)
  private readonly transloco = inject(TranslocoService)

  professionalProfile = input<ProfessionalProfile | null>(null)
  user = input<User | null>(null)
  saving = input<boolean>(false)

  // ── Ubicación CR ──────────────────────────────
  provincias = signal<LocationOption[]>([])
  cantones = signal<LocationOption[]>([])
  distritos = signal<LocationOption[]>([])

  selectedProvinciaId = signal<string>('')
  selectedCantonId = signal<string>('')
  selectedDistritoId = signal<string>('')

  locationTouched = signal(false)

  guardar = output<ProfessionalProfileCreateDto | ProfessionalProfileUpdateDto>()
  cancelar = output<void>()

  loadingCantones = signal(false)
  loadingDistritos = signal(false)
  uploadingImage = signal(false)
  imagePreview = signal<string | null>(null)
  selectedImageFile = signal<File | null>(null)

  locationInvalid = computed(() =>
    !this.selectedProvinciaId() || !this.selectedCantonId() || !this.selectedDistritoId()
  )

  professionalProfileModel = signal<ProfessionalProfileFormModel>({
    title: '',
    description: '',
    yearsOfExperience: 0,
    mode: 'PRESENTIAL',
    address: '',
    hourlyRate: 0,
    isAvailable: true,
    image: '',

    user: this.user() ?? {
      name: '',
      email: '',
      password: '',
      phone: '',
    }
  })

  // Validation messages are resolved lazily at validation time so they
  // follow the active Transloco language.
  professionalProfileForm = form(this.professionalProfileModel, (path) => {
    //Title
    required(path.title, {
      message: () => this.transloco.translate('validation.required')
    })
    minLength(path.title, 3, {
      message: () => this.transloco.translate('validation.minLength', { n: 3 })
    })
    maxLength(path.title, 120, {
      message: () => this.transloco.translate('validation.maxLength', { n: 120 })
    })
    pattern(path.title, /^[a-zA-ZÁÉÍÓÚáéíóúÑñ0-9\s:'\-&.]+$/, {
      message: () => this.transloco.translate('validation.patternText')
    })
    validate(path.title, (ctx) => {
      const title = ctx.value().trim()
      if (title.length > 0 && title === title.toUpperCase()) {
        return {
          kind: 'nombreMayusculas',
          message: this.transloco.translate('validation.noAllCaps')
        }
      }
      return undefined
    })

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

    //Years of Experience
    required(path.yearsOfExperience, {
      message: () => this.transloco.translate('validation.required')
    })
    min(path.yearsOfExperience, 0, {
      message: () => this.transloco.translate('validation.notNegative')
    })
    validate(path.yearsOfExperience, (ctx) => {
      const years = Number(ctx.value())
      if (!Number.isInteger(years)) {
        return {
          kind: 'yearsOfExperienceNotInteger',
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

    //Address
    required(path.address, {
      message: () => this.transloco.translate('validation.required')
    })
    minLength(path.address, 5, {
      message: () => this.transloco.translate('validation.minLength', { n: 5 })
    })
    maxLength(path.address, 200, {
      message: () => this.transloco.translate('validation.maxLength', { n: 200 })
    })

    //Name
    required(path.user.name, {
      message: () => this.transloco.translate('validation.required')
    })
    minLength(path.user.name, 3, {
      message: () => this.transloco.translate('validation.minLength', { n: 3 })
    })
    maxLength(path.user.name, 100, {
      message: () => this.transloco.translate('validation.maxLength', { n: 100 })
    })
    pattern(path.user.name, /^[a-zA-ZÁÉÍÓÚáéíóúÑñ\s]+$/, {
      message: () => this.transloco.translate('validation.patternLettersOnly')
    })

    //Email
    required(path.user.email, {
      message: () => this.transloco.translate('validation.email.required')
    })
    pattern(path.user.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/, {
      message: () => this.transloco.translate('validation.email.invalid')
    })

    //Password
    required(path.user.password, {
      message: () => this.transloco.translate('validation.password.required')
    })
    minLength(path.user.password, 6, {
      message: () => this.transloco.translate('validation.password.min_length')
    })
    maxLength(path.user.password, 100, {
      message: () => this.transloco.translate('validation.maxLength', { n: 100 })
    })

    //Phone
    required(path.user.phone, {
      message: () => this.transloco.translate('validation.required')
    })
    pattern(path.user.phone, /^[0-9]{8}$/, {
      message: () => this.transloco.translate('validation.phoneFormat')
    })

    //Hourly Rate
    required(path.hourlyRate, {
      message: () => this.transloco.translate('validation.required')
    })
    min(path.hourlyRate, 1, {
      message: () => this.transloco.translate('validation.positive')
    })
    validate(path.hourlyRate, (ctx) => {
      const hourlyRate = Number(ctx.value())
      if (hourlyRate > 100000) {
        return {
          kind: 'hourlyRateExcessive',
          message: this.transloco.translate('validation.hourlyRateMax')
        }
      }
      return undefined
    })

    //Is Available
    required(path.isAvailable, {
      message: () => this.transloco.translate('validation.required')
    })
  })

  isEdit = computed(() => this.professionalProfile() !== null)

  isSubmitting = computed(() => this.saving() || this.uploadingImage())

  constructor() {
    // 1) Carga inicial de provincias (esto faltaba)
    this.locationService.getProvincias().subscribe((data) => this.provincias.set(data))

    // 2) Recompone `address` SOLO cuando el usuario ya tocó los selects de ubicación.
    //    El guard `locationTouched` evita que este effect pise el address original
    //    que viene del backend cuando estás editando y aún no cambiaste nada.
    effect(() => {
      if (!this.locationTouched()) return

      const provinciaName = this.provincias().find((p) => p.id === this.selectedProvinciaId())?.name ?? ''
      const cantonName = this.cantones().find((c) => c.id === this.selectedCantonId())?.name ?? ''
      const distritoName = this.distritos().find((d) => d.id === this.selectedDistritoId())?.name ?? ''

      const parts = [distritoName, cantonName, provinciaName].filter(Boolean)
      const composed = parts.join(', ')

      this.professionalProfileModel.update((value) => ({ ...value, address: composed }))
    })

    // 3) Tu effect existente, sin cambios (elimina las 2 líneas muertas de arriba
    //    que calculaban provinciaName/cantonName/distritoName y luego eran
    //    sobrescritas de inmediato por el .set() de abajo — no hacían nada)
    effect(() => {
      const professionalProfile = this.professionalProfile()
      if (!professionalProfile) {
        this.resetForm()
        return
      }
      this.professionalProfileModel.set({
        title: professionalProfile.title ?? '',
        description: professionalProfile.description ?? '',
        yearsOfExperience: professionalProfile.yearsOfExperience ?? 0,
        mode: professionalProfile.mode ?? '',
        address: professionalProfile.address ?? '',
        hourlyRate: Number(professionalProfile.hourlyRate ?? 0),
        isAvailable: professionalProfile.isAvailable ?? true,
        image: professionalProfile.image ?? '',

        user: professionalProfile.user ?? {
          id: 0,
          name: '',
          email: '',
          password: '',
          phone: '',
          state: true,
        }
      })
      this.selectedImageFile.set(null)
      this.imagePreview.set(
        professionalProfile.image ? this.imageService.getImageUrl(professionalProfile.image) : null
      )
    })
  }

  private resetForm() {
    this.professionalProfileModel.set({
      title: '',
      description: '',
      yearsOfExperience: 0,
      mode: 'PRESENTIAL',
      address: '',
      hourlyRate: 0,
      isAvailable: true,
      image: '',
      user: {
        name: '',
        email: '',
        password: '',
        phone: '',
      }
    })
    this.selectedImageFile.set(null)
    this.imagePreview.set(null)
  }
  onProvinciaChange(provinciaId: string) {
    this.locationTouched.set(true)
    this.selectedProvinciaId.set(provinciaId)
    this.selectedCantonId.set('')
    this.selectedDistritoId.set('')
    this.cantones.set([])
    this.distritos.set([])

    if (!provinciaId) return

    this.loadingCantones.set(true)
    this.locationService.getCantones(provinciaId).subscribe({
      next: (data) => this.cantones.set(data),
      complete: () => this.loadingCantones.set(false),
    })
  }

  onCantonChange(cantonId: string) {
    this.locationTouched.set(true)
    this.selectedCantonId.set(cantonId)
    this.selectedDistritoId.set('')
    this.distritos.set([])

    if (!cantonId) return

    this.loadingDistritos.set(true)
    this.locationService
      .getDistritos(this.selectedProvinciaId(), cantonId)
      .subscribe({
        next: (data) => this.distritos.set(data),
        complete: () => this.loadingDistritos.set(false),
      })
  }

  onDistritoChange(distritoId: string) {
    this.locationTouched.set(true)
    this.selectedDistritoId.set(distritoId)
  }

  onImageSelected(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    this.selectedImageFile.set(file)
    this.imagePreview.set(URL.createObjectURL(file))
  }

  submit() {
    if (this.isSubmitting()) return
    if (!this.isEdit() && this.locationInvalid()) {
      this.locationTouched.set(true)
      return
    }

    this.marcarCamposComoTocados()
    if (this.formularioInvalido()) return

    const file = this.selectedImageFile()
    if (file) {
      this.subirImagenYGuardar(file)
      return
    }
    this.emitirGuardar()
  }

  private marcarCamposComoTocados() {
    this.professionalProfileForm.title().markAsTouched()
    this.professionalProfileForm.description().markAsTouched()
    this.professionalProfileForm.yearsOfExperience().markAsTouched()
    this.professionalProfileForm.mode().markAsTouched()
    this.professionalProfileForm.address().markAsTouched()
    this.professionalProfileForm.hourlyRate().markAsTouched()
    this.professionalProfileForm.isAvailable().markAsTouched()
    this.professionalProfileForm.image().markAsTouched()
  }

  private formularioInvalido(): boolean {
    return (
      this.professionalProfileForm.title().invalid() ||
      this.professionalProfileForm.description().invalid() ||
      this.professionalProfileForm.yearsOfExperience().invalid() ||
      this.professionalProfileForm.mode().invalid() ||
      this.professionalProfileForm.address().invalid() ||
      this.professionalProfileForm.hourlyRate().invalid() ||
      this.professionalProfileForm.isAvailable().invalid() ||
      this.professionalProfileForm.image().invalid()
    )
  }

  private subirImagenYGuardar(file: File) {
    this.uploadingImage.set(true)
    this.imageService.upload(file).subscribe({
      next: (response) => {
        this.professionalProfileModel.update((value) => ({
          ...value,
          image: response.fileName,
        }))
        this.selectedImageFile.set(null)
        this.emitirGuardar()
      },
      error: () => {
        alert(this.transloco.translate('professional.form.image.uploadError'))
      },
      complete: () => {
        this.uploadingImage.set(false)
      },
    })
  }

  private emitirGuardar() {
    const dto = this.buildDto()
    console.log('JSON enviado al API:', dto)
    this.guardar.emit(dto)
  }

  getImageUrl(imageName: string): string {
    return this.professionalProfileService.getImageUrl(imageName);
  }

  private buildDto(): ProfessionalProfileCreateDto | ProfessionalProfileUpdateDto {
    const value = this.professionalProfileModel()
    return {
      title: value.title.trim(),
      description: value.description.trim(),
      yearsOfExperience: Number(value.yearsOfExperience),
      mode: value.mode,
      address: value.address.trim(),
      hourlyRate: Number(value.hourlyRate),
      isAvailable: value.isAvailable,
      image: value.image,

      user: {
        name: value.user.name.trim(),
        email: value.user.email.trim(),
        password: value.user.password,
        phone: value.user.phone.trim(),
      }
    }
  }
}