import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked
} from '@angular/core'
import { CommonModule } from '@angular/common'
import {
  FormField,
  form,
  required,
  validate
} from '@angular/forms/signals'

import { MatCardModule } from '@angular/material/card'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatInputModule } from '@angular/material/input'
import { MatSelectModule } from '@angular/material/select'
import { MatCheckboxModule } from '@angular/material/checkbox'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'
import { MatDatepickerModule } from '@angular/material/datepicker'
import { MatNativeDateModule } from '@angular/material/core'

import {
  Appointment,
  AppointmentFormModel,
  AppointmentCreateDto,
  AppointmentUpdateDto,
} from '../../../core/models/appointment.model'

import { User } from '../../../core/models/user.model'
import { Service } from '../../../core/models/service.model'
import { Implant } from '../../../core/models/Implant.model'
import { ImplantService } from '../../../core/services/implant.service'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'

@Component({
  selector: 'app-appointment-form',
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
    MatDatepickerModule,
    MatNativeDateModule,
    TranslocoModule
  ],
  templateUrl: './appointment-form.html',
  styleUrl: './appointment-form.scss',
})
// ... imports intactos ...

export class AppointmentForm {
  private readonly transloco = inject(TranslocoService)
  private readonly implantService = inject(ImplantService)

  services = input<Service[]>([], { alias: 'service' })
  appointment = input<Appointment | null>(null)
  user = input<User | null>(null)
  saving = input<boolean>(false)

  /** Ids de implantes heredados del loadout de cyberware (?implants=...). */
  implantIds = input<number[]>([])

  guardar = output<AppointmentCreateDto | AppointmentUpdateDto>()
  cancelar = output<void>()

  /** Chips del handoff: implantes seleccionados en la página de cyberware. */
  implants = signal<Implant[]>([])

  AppointmentModel = signal<AppointmentFormModel>({
    idUser: 0,
    idService: 0,
    idProfessional: 0,
    appointmentDate: new Date(),
    startTime: 0,
    endTime: 0,
    mode: 'PRESENTIAL',
    userComment: '',
    professionalComment: '',
  })

  // Validation messages are resolved lazily at validation time so they
  // follow the active Transloco language.
  AppointmentForm = form(this.AppointmentModel, (path) => {
    const requiredMessage = () => this.transloco.translate('validation.required')

    // ── Service / professional ────────────────────────────────────
    // required() alone is NOT enough for numeric selects: signal forms only
    // treat NaN as an "empty" number, so the initial 0 would pass silently.
    // A positive-selection rule is layered on top to force a real pick.
    required(path.idService, { message: requiredMessage })
    validate(path.idService, ({ value }) => this.notSelectedError(value()))

    required(path.idProfessional, { message: requiredMessage })
    validate(path.idProfessional, ({ value }) => this.notSelectedError(value()))

    // ── Appointment date: required + not in the past ──────────────
    required(path.appointmentDate, { message: requiredMessage })
    validate(path.appointmentDate, ({ value }) => {
      const selected = value()
      if (!selected) return undefined

      const startOfToday = new Date()
      startOfToday.setHours(0, 0, 0, 0)

      return selected.getTime() < startOfToday.getTime()
        ? { kind: 'pastDate', message: this.transloco.translate('validation.pastDate') }
        : undefined
    })

    // ── Start time: required + strict range (0 < start < 24) ──────
    required(path.startTime, { message: requiredMessage })
    validate(path.startTime, ({ value }) => this.hourRangeError(value()))

    // ── End time: required + range + strictly after start ─────────
    // Cross-field rule: reads the sibling startTime field state inside the
    // validation computation so it re-runs reactively when start changes.
    required(path.endTime, { message: requiredMessage })
    validate(path.endTime, ({ value }) => this.endTimeError(value()))

    // ── Modality: auto-filled from service, kept required as guard ─
    required(path.mode, { message: requiredMessage })
  })

  /** Error for numeric selectors stuck at their 0 "nothing picked" value. */
  private notSelectedError(value: unknown) {
    if (typeof value === 'number' && !Number.isNaN(value) && value > 0) return undefined
    return { kind: 'required' as const, message: this.transloco.translate('validation.required') }
  }

  /** Strict hour-range error: value must be within (0, 24), fractions allowed. */
  private hourRangeError(value: unknown) {
    if (typeof value !== 'number' || Number.isNaN(value)) return undefined
    if (value <= 0 || value >= 24) {
      return { kind: 'hourRange' as const, message: this.transloco.translate('validation.hourRange') }
    }
    return undefined
  }

  /** End-time error chain: range first, then strictly-after-start. */
  private endTimeError(value: unknown) {
    const rangeError = this.hourRangeError(value)
    if (rangeError) return rangeError

    // Sibling read happens at validation time (inside the reactive
    // computation), so endTime re-validates whenever startTime changes.
    const start = this.AppointmentForm?.startTime()?.value()
    if (typeof value === 'number' && typeof start === 'number' && !Number.isNaN(start) && value <= start) {
      return {
        kind: 'endAfterStart' as const,
        message: this.transloco.translate('validation.endAfterStart'),
      }
    }
    return undefined
  }

  /** Earliest selectable date for the datepicker (today). */
  protected readonly minDate = new Date()

  isEdit = computed(() => this.appointment() !== null)
  isSubmitting = computed(() => this.saving())

  selectedService = computed(() => {
    const serviceId = this.AppointmentModel().idService
    return this.services().find(s => s.id === serviceId) ?? null
  })

  /** Con chips del handoff solo se ofrecen los servicios que instalan implantes. */
  serviciosDisponibles = computed(() =>
    this.implants().length === 0
      ? this.services()
      : this.services().filter(s => s.allowsImplants)
  )

  /** Subtotal de implantes del loadout (quantity 1 c/u). */
  implantesSubtotal = computed(() =>
    this.implants().reduce((acc, implant) => acc + Number(implant.basePrice ?? 0), 0)
  )

  /** Total estimado de la sesión: precio del servicio + implantes. */
  precioTotal = computed(
    () => Number(this.selectedService()?.basePrice ?? 0) + this.implantesSubtotal()
  )

  constructor() {
    effect(() => {
      const currentUser = this.user()
      if (currentUser && !this.appointment()) {
        this.AppointmentModel.update(m => ({ ...m, idUser: currentUser.id }))
      }
    })

    // Handoff desde cyberware: carga los chips con los implantes pedidos.
    effect(() => {
      const ids = this.implantIds()
      if (ids.length === 0) return

      untracked(() =>
        this.implantService.listarActivos().subscribe({
          next: ({ data }) => {
            const porId = new Map((data ?? []).map(implant => [implant.id, implant]))
            // Preserva el orden de selección del usuario (no el del API).
            const chips = ids
              .map(id => porId.get(id))
              .filter((implant): implant is Implant => implant !== undefined)
            this.implants.set(chips)
          },
          error: () => {
            // Fallo silencioso: los chips simplemente quedan vacíos.
          },
        })
      )
    })

    // Con chips activos, si el servicio elegido no es de instalación de
    // implantes, resetea el servicio y sus campos auto-rellenados.
    effect(() => {
      if (this.implants().length === 0) return

      const currentServiceId = this.AppointmentModel().idService
      if (currentServiceId === 0) return
      if (this.serviciosDisponibles().some(s => s.id === currentServiceId)) return

      untracked(() => this.onServiceChange(0))
    })

    effect(() => {
      const currentAppointment = this.appointment()
      if (!currentAppointment) {
        // untracked: resetForm() reads user(); tracking it would wipe the
        // form (and the auto-calculated endTime) whenever the session
        // profile resolves asynchronously after page load.
        untracked(() => this.resetForm())
        return
      }

      this.AppointmentModel.set({
        idUser: currentAppointment.idUser,
        idService: currentAppointment.idService,
        idProfessional: currentAppointment.idProfessional,
        appointmentDate: new Date(currentAppointment.appointmentDate),
        startTime: currentAppointment.startTime,
        endTime: currentAppointment.endTime,
        mode: currentAppointment.mode,
        userComment: currentAppointment.userComment ?? '',
        professionalComment: currentAppointment.professionalComment ?? '',
      })
    })
  }

  formatTime(decimalHours: number | string | null | undefined): string {
    const numericHours = Number(decimalHours) || 0

    const hours = Math.floor(numericHours)
    const minutes = Math.round((numericHours - hours) * 60)

    const formattedHours = String(hours % 24).padStart(2, '0')
    const formattedMinutes = String(minutes).padStart(2, '0')

    return `${formattedHours}:${formattedMinutes}`
  }


  onServiceChange(serviceId: number) {
    const foundService = this.services().find(s => s.id === serviceId)

    // Convertimos explícitamente a Number para evitar concatenación de cadenas
    const duration = Number(foundService?.estimatedDuration) || 1
    const currentStartTime = Number(this.AppointmentModel().startTime) || 0

    this.AppointmentModel.update(m => ({
      ...m,
      idService: serviceId,
      idProfessional: foundService?.idProfessional ?? 0,
      mode: foundService?.mode ?? 'PRESENTIAL',
      endTime: currentStartTime + duration
    }))

    // Chips activos + servicio elegido que no instala implantes → limpia el handoff.
    if (
      this.implants().length > 0 &&
      foundService !== undefined &&
      !foundService.allowsImplants
    ) {
      this.implants.set([])
    }
  }

  /** Quita un chip del handoff (el servicio vuelve a la lista completa). */
  quitarImplante(implantId: number) {
    this.implants.update(lista => lista.filter(implant => implant.id !== implantId))
  }

  /**
   * Al cambiar la hora de inicio: recalcula automátiamente End Time
   */
  onStartTimeChange(newStartTime: string | number) {
    // Conversión numérica estricta
    const startTime = Number(newStartTime) || 0
    const duration = Number(this.selectedService()?.estimatedDuration) || 1

    this.AppointmentModel.update(m => ({
      ...m,
      startTime,
      endTime: startTime + duration
    }))
  }

  private resetForm() {
    this.AppointmentModel.set({
      idUser: this.user()?.id ?? 0,
      idService: 0,
      idProfessional: 0,
      appointmentDate: new Date(),
      startTime: 0,
      endTime: 0,
      mode: 'PRESENTIAL',
      userComment: '',
      professionalComment: '',
    })
  }

  submit() {
    if (this.isSubmitting()) return

    this.marcarCamposComoTocados()
    if (this.formularioInvalido()) return

    this.emitirGuardar()
  }

  private marcarCamposComoTocados() {
    this.AppointmentForm.idService().markAsTouched()
    this.AppointmentForm.idProfessional().markAsTouched()
    this.AppointmentForm.appointmentDate().markAsTouched()
    this.AppointmentForm.startTime().markAsTouched()
    this.AppointmentForm.endTime().markAsTouched()
    this.AppointmentForm.mode().markAsTouched()
  }

  private formularioInvalido(): boolean {
    return (
      this.AppointmentForm.idService().invalid() ||
      this.AppointmentForm.idProfessional().invalid() ||
      this.AppointmentForm.appointmentDate().invalid() ||
      this.AppointmentForm.startTime().invalid() ||
      this.AppointmentForm.endTime().invalid() ||
      this.AppointmentForm.mode().invalid()
    )
  }

  private emitirGuardar() {
    const dto = this.buildDto()
    this.guardar.emit(dto)
  }

  private buildDto(): AppointmentCreateDto | AppointmentUpdateDto {
    const value = this.AppointmentModel()
    return {
      idUser: value.idUser || this.user()?.id || 0,
      idService: value.idService,
      idProfessional: value.idProfessional,
      appointmentDate: value.appointmentDate,
      startTime: Number(value.startTime),
      endTime: Number(value.endTime),
      mode: value.mode,
      userComment: value.userComment ?? '',
      professionalComment: value.professionalComment ?? '',

      // Espeja el zod dto del API: implants: [{ id, quantity }]
      implants: this.implants().map(i => ({ id: i.id, quantity: 1 })),

      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
}