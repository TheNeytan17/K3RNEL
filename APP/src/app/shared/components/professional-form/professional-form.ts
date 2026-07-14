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
import { LocationService, LocationOption } from '../../../core/services/location.service'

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
  ],
  templateUrl: './professional-form.html',
  styleUrl: './professional-form.scss',
})
export class ProfessionalForm {
  private readonly imageService = inject(ImageService)
  private readonly locationService = inject(LocationService)
  private readonly professionalProfileService = inject(ProfessionalProfileService)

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

  professionalProfileForm = form(this.professionalProfileModel, (path) => {
    //Title
    required(path.title, {
      message: 'The title is required'
    })
    minLength(path.title, 3, {
      message: 'Minimum 3 characters'
    })
    maxLength(path.title, 120, {
      message: 'Maximum 120 characters'
    })
    pattern(path.title, /^[a-zA-ZÁÉÍÓÚáéíóúÑñ0-9\s:'\-&.]+$/, {
      message: 'The title can only contain letters, numbers, spaces and basic signs'
    })
    validate(path.title, (ctx) => {
      const title = ctx.value().trim()
      if (title.length > 0 && title === title.toUpperCase()) {
        return {
          kind: 'nombreMayusculas',
          message: 'No escriba todo el nombre en mayúsculas'
        }
      }
      return undefined
    })

    if (path.description !== undefined && path.description !== null) {
      //Description
      required(path.description, {
        message: 'The description is required'
      })
      minLength(path.description, 20, {
        message: 'The description must have at least 20 characters'
      })
      maxLength(path.description, 500, {
        message: 'Maximum 500 characters'
      })
      validate(path.description, (ctx) => {
        const description = ctx.value().trim()
        if (description.length > 0 && description.split(/\s+/).length < 5) {
          return {
            kind: 'descriptionShort',
            message: 'The description must contain at least 5 words'
          }
        }
        return undefined
      })
    }

    //Years of Experience
    required(path.yearsOfExperience, {
      message: 'The years of experience is required'
    })
    min(path.yearsOfExperience, 0, {
      message: 'The years of experience cannot be negative'
    })
    validate(path.yearsOfExperience, (ctx) => {
      const years = Number(ctx.value())
      if (!Number.isInteger(years)) {
        return {
          kind: 'yearsOfExperienceNotInteger',
          message: 'The years of experience must be an integer'
        }
      }
      return undefined
    })

    //Mode
    required(path.mode, {
      message: 'The mode is required'
    })

    validate(path.mode, (ctx) => {
      const mode = ctx.value()
      if (!{ PRESENTIAL: true, VIRTUAL: true, HYBRID: true }[mode]) {
        return {
          kind: 'modeInvalid',
          message: 'The mode must be PRESENTIAL, VIRTUAL or HYBRID'
        }
      }
      return undefined
    })

    //Address
    required(path.address, {
      message: 'The address is required'
    })
    minLength(path.address, 5, {
      message: 'The address must have at least 5 characters'
    })
    maxLength(path.address, 200, {
      message: 'Maximum 200 characters'
    })

    //Name
    required(path.user.name, {
      message: 'The name is required'
    })
    minLength(path.user.name, 3, {
      message: 'Minimum 3 characters'
    })
    maxLength(path.user.name, 100, {
      message: 'Maximum 100 characters'
    })
    pattern(path.user.name, /^[a-zA-ZÁÉÍÓÚáéíóúÑñ\s]+$/, {
      message: 'The name can only contain letters and spaces'
    })

    //Email
    required(path.user.email, {
      message: 'The email is required'
    })
    pattern(path.user.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/, {
      message: 'The email must be a valid email address'
    })
    
    //Password
    required(path.user.password, {
      message: 'The password is required'
    })
    minLength(path.user.password, 6, {
      message: 'Minimum 6 characters'
    })
    maxLength(path.user.password, 100, {
      message: 'Maximum 100 characters'
    })

    //Phone
    required(path.user.phone, {
      message: 'The phone is required'
    })
    pattern(path.user.phone, /^[0-9]{8}$/, {
      message: 'The phone must be a valid Costa Rican phone number (8 digits)'
    })

    //Hourly Rate
    required(path.hourlyRate, {
      message: 'The hourly rate is required'
    })
    min(path.hourlyRate, 1, {
      message: 'The hourly rate must be greater than 0'
    })
    validate(path.hourlyRate, (ctx) => {
      const hourlyRate = Number(ctx.value())
      if (hourlyRate > 100000) {
        return {
          kind: 'hourlyRateExcessive',
          message: 'The hourly rate cannot exceed ₡100,000'
        }
      }
      return undefined
    })

    //Is Available
    required(path.isAvailable, {
      message: 'The availability is required'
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
        alert('No se pudo subir la imagen')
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