import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  OnInit,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import { Appointment } from '../../../core/models/appointment.model';
import { Review } from '../../../core/models/review.model';
import { AppointmentService } from '../../../core/services/appointment.service';
import { NotificationService } from '../../../core/services/notification.service';

// ── Time helpers (same logic as the professional/admin agendas) ─────
// Prisma serializes Decimal fields as JSON strings ("9", "14.50"):
// always normalize before arithmetic to avoid accidental concatenation.
function normalizeDecimalHours(value: number | string | null | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Converts normalized decimal hours to minutes since midnight. */
function decimalHoursToMinutes(value: number): number {
  const hours = Math.floor(value);
  const minutes = Math.round((value - hours) * 60);

  return hours * 60 + minutes;
}

function minutesToHHMM(minutes: number): { hour: number; minute: number; dayOffset: number } {
  const dayOffset = Math.floor(minutes / 1440);
  const normalizedMinutes = minutes % 1440;

  return {
    hour: Math.floor(normalizedMinutes / 60) % 24,
    minute: normalizedMinutes % 60,
    dayOffset,
  };
}

function toPlainDateFromApiValue(value: Date | string): Temporal.PlainDate {
  const isoDate = typeof value === 'string'
    ? value
    : value.toISOString();

  return Temporal.PlainDate.from(isoDate.slice(0, 10));
}

function toZonedDateTime(
  date: Date | string,
  decimalHours: number
): Temporal.ZonedDateTime {
  const tz = 'America/Costa_Rica';
  const civilDate = toPlainDateFromApiValue(date);
  const totalMinutes = decimalHoursToMinutes(decimalHours);
  const { hour, minute, dayOffset } = minutesToHHMM(totalMinutes);
  const targetDate = civilDate.add({ days: dayOffset });

  return Temporal.ZonedDateTime.from({
    year: targetDate.year,
    month: targetDate.month,
    day: targetDate.day,
    hour,
    minute,
    second: 0,
    timeZone: tz,
  });
}

/**
 * Effective end of the appointment in normalized decimal hours.
 * Prefers the appointment's own endTime; falls back to start +
 * estimated service duration when endTime is missing.
 */
function effectiveEndHours(cita: Appointment): number {
  const startHours = normalizeDecimalHours(cita.startTime);

  return cita.endTime != null && cita.endTime !== ''
    ? normalizeDecimalHours(cita.endTime)
    : startHours + normalizeDecimalHours(cita.service?.estimatedDuration ?? 1);
}

type AppointmentAction = 'accept' | 'reject' | 'cancel' | 'complete';

@Component({
  selector: 'app-appointment-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DatePipe,
    RouterLink,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule,
  ],
  templateUrl: './appointment-detail.html',
  styleUrl: './appointment-detail.scss',
})
export class AppointmentDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly appointmentService = inject(AppointmentService);
  private readonly transloco = inject(TranslocoService);
  private readonly notificaciones = inject(NotificationService);

  appointment = signal<Appointment | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  // ── Status actions (mirrors the agenda pages) ────────────────
  // Role visibility is enforced by route guards; button visibility
  // here depends only on the current status, same as the agendas.
  readonly accionPendiente = signal<{
    cita: Appointment;
    accion: AppointmentAction;
  } | null>(null);
  readonly motivoRechazo = signal('');
  readonly errorAccion = signal<string | null>(null);
  readonly procesando = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.error.set(
        this.transloco.translate('appointment.detail.error.invalidId'),
      );
      return;
    }
    this.loadAppointment(id);
  }

  loadAppointment(id: number): void {
    this.loading.set(true);
    this.error.set(null);

    this.appointmentService.obtenerPorId(id).subscribe({
      next: (response: any) => {
        // Soporta respuesta envuelta en .data o directa
        const data = response?.data || response;
        this.appointment.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(
          this.transloco.translate('appointment.detail.error.loadFailed'),
        );
        this.loading.set(false);
      },
    });
  }

  formatTime(hourStr?: string): string {
    if (!hourStr) return 'N/A';
    const hour = parseInt(hourStr, 10);
    if (isNaN(hour)) return hourStr;
    return `${hour.toString().padStart(2, '0')}:00`;
  }

  // ── Status actions (same flow as the agenda pages) ───────────
  /** Opens the confirmation modal for the requested action. */
  solicitarAccion(
    cita: Appointment,
    accion: AppointmentAction,
  ): void {
    this.errorAccion.set(null);
    this.motivoRechazo.set('');
    this.accionPendiente.set({ cita, accion });
  }

  /** Color of the ACTION (not the status): green accept, red reject/cancel */
  accionColor(accion: AppointmentAction): string {
    if (accion === 'accept') return '#22C55E';
    if (accion === 'reject' || accion === 'cancel') return '#EF4444';
    if (accion === 'complete') return '#00E5FF';
    return '#97A0AA';
  }

  cerrarModalAccion(): void {
    if (this.procesando()) return;
    this.accionPendiente.set(null);
  }

  confirmarAccion(): void {
    const pend = this.accionPendiente();
    if (!pend || this.procesando()) return;

    const { cita, accion } = pend;

    let motivo: string | undefined;
    if (accion === 'reject') {
      motivo = this.motivoRechazo().trim();
      if (!motivo) {
        this.errorAccion.set(
          this.transloco.translate('appointment.agenda.confirm.motivoRequired'),
        );
        return;
      }
    }

    this.procesando.set(true);
    this.errorAccion.set(null);

    const peticiones = {
      accept: this.appointmentService.aceptar(cita.id),
      reject: this.appointmentService.rechazar(cita.id, motivo),
      cancel: this.appointmentService.cancelar(cita.id),
      complete: this.appointmentService.completar(cita.id),
    } as const;

    peticiones[accion]
      .pipe(finalize(() => this.procesando.set(false)))
      .subscribe({
        next: () => {
          this.accionPendiente.set(null);
          this.notificaciones.success(
            this.transloco.translate(`appointment.agenda.confirm.toast.${accion}`),
          );
          // Refresh local state so the status chip and history reflect
          // the change without a full page reload.
          this.loadAppointment(cita.id);
        },
        error: err => {
          const msg =
            err.error?.message ??
            this.transloco.translate('appointment.agenda.error.generic');
          this.errorAccion.set(msg);
          this.notificaciones.error(msg);
        },
      });
  }

  /**
   * Complete is only allowed once the appointment end instant has passed
   * (America/Costa_Rica, same instant the calendar paints).
   */
  puedoCompletar(cita: Appointment): boolean {
    const endEpochMs = toZonedDateTime(cita.appointmentDate, effectiveEndHours(cita))
      .epochMilliseconds;
    return Date.now() >= endEpochMs;
  }

  getStatusColor(status?: string): string {
    switch (status) {
      case 'PENDING': return '#FFB800';
      case 'ACCEPTED': return '#C8FF17';
      case 'REJECTED': return '#D600FF';
      case 'CANCELLED': return '#EF4444';
      case 'COMPLETED': return '#00E5FF';
      default: return '#97A0AA';
    }
  }

  getImageUrl(imageName: string): string {
    return this.appointmentService.getImageUrl(imageName);
  }

  /** Duración en horas: el API envía startTime/endTime como string (Prisma Decimal) o number */
  durationHrs(app: Appointment): number {
    return Number(app.endTime ?? 0) - Number(app.startTime ?? 0);
  }

  /** Reseña del cliente (1:1 con la cita): primera si existe */
  review(app: Appointment): Review | null {
    return app.reviews?.[0] ?? null;
  }

  /** Array de 5 posiciones para pintar las estrellas (true = llena) */
  stars(rating: number): boolean[] {
    const r = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
    return Array.from({ length: 5 }, (_, i) => i < r);
  }
}