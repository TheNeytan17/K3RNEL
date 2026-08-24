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
    MatNativeDateModule
  ],
  templateUrl: './appointment-form.html',
  styleUrl: './appointment-form.scss',
})
// ... imports intactos ...

export class AppointmentForm {
  services = input<Service[]>([], { alias: 'service' })
  appointment = input<Appointment | null>(null)
  user = input<User | null>(null)
  saving = input<boolean>(false)

  guardar = output<AppointmentCreateDto | AppointmentUpdateDto>()
  cancelar = output<void>()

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
    appointmentImplants: [],
  })

  AppointmentForm = form(this.AppointmentModel, (path) => {
    required(path.idUser, { message: 'The user ID is required' })
    required(path.idService, { message: 'The service ID is required' })
    required(path.idProfessional, { message: 'The professional ID is required' })
    required(path.appointmentDate, { message: 'The appointment date is required' })
    validate(path.appointmentDate, ({ value }) => {
      const selected = value()
      if (!selected) return undefined

      const startOfToday = new Date()
      startOfToday.setHours(0, 0, 0, 0)

      return selected.getTime() < startOfToday.getTime()
        ? { kind: 'pastDate', message: 'The appointment date cannot be in the past' }
        : undefined
    })
    required(path.startTime, { message: 'The start time is required' })
    required(path.endTime, { message: 'The end time is required' })
    required(path.mode, { message: 'The mode is required' })
  })

  /** Earliest selectable date for the datepicker (today). */
  protected readonly minDate = new Date()

  isEdit = computed(() => this.appointment() !== null)
  isSubmitting = computed(() => this.saving())

  selectedService = computed(() => {
    const serviceId = this.AppointmentModel().idService
    return this.services().find(s => s.id === serviceId) ?? null
  })

  constructor() {
    effect(() => {
      const currentUser = this.user()
      if (currentUser && !this.appointment()) {
        this.AppointmentModel.update(m => ({ ...m, idUser: currentUser.id }))
      }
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
        appointmentImplants: currentAppointment.appointmentImplants ?? [],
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
      appointmentImplants: [],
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
    console.log('Emitting guardar with DTO:', dto)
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

      appointmentImplants: value.appointmentImplants ?? [],

      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
}