import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { NotificationService } from '../../../core/services/notification.service';
import { finalize } from 'rxjs';

import { CalendarComponent } from '@schedule-x/angular';
import {
  createCalendar,
  createViewDay,
  createViewList,
  createViewMonthAgenda,
  createViewWeek,
} from '@schedule-x/calendar';
import { createEventsServicePlugin } from '@schedule-x/events-service';
import { translations as sxTranslations } from '@schedule-x/translations';

import { AppointmentService } from '../../../core/services/appointment.service';
import { Appointment } from '../../../core/models/appointment.model';

// ─────────────────────────────────────────────────────────────
// Helpers para convertir el modelo de citas al formato Temporal
// que requiere schedule-x v3+
// ─────────────────────────────────────────────────────────────

/**
 * Normaliza un valor de horas decimales que llega del API.
 * Prisma serializa los campos Decimal como strings JSON ("9", "14.50"),
 * así que el valor puede llegar como number o string; siempre devuelve
 * un número finito para evitar concatenaciones al sumar offsets.
 */
function normalizeDecimalHours(value: number | string | null | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Convierte horas decimales (ya normalizadas) a minutos desde medianoche. */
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

/**
 * Construye un Temporal.ZonedDateTime a partir de:
 * @param date  - appointmentDate (Date de JS)
 * @param decimalHours - hora en horas decimales YA NORMALIZADAS (ver normalizeDecimalHours)
 */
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

// ── Mapa estado → calendarId ──────────────────────────────────
const STATUS_CALENDAR_ID: Record<string, string> = {
  PENDING:   'pending',
  ACCEPTED:  'accepted',
  REJECTED:  'rejected',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
};

/**
 * Hora de fin efectiva de la cita en horas decimales normalizadas.
 * Prefiere el endTime propio de la cita; si no viene, cae a inicio + duración
 * estimada del servicio (ambos en horas, según prisma/schema.prisma).
 */
function effectiveEndHours(cita: Appointment): number {
  const startHours = normalizeDecimalHours(cita.startTime);

  return cita.endTime != null && cita.endTime !== ''
    ? normalizeDecimalHours(cita.endTime)
    : startHours + normalizeDecimalHours(cita.service?.estimatedDuration ?? 1);
}

// ─────────────────────────────────────────────────────────────

@Component({
  selector: 'app-appointment-professional-agenda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FormsModule,
    MatIconModule,
    TranslocoModule,
    CalendarComponent,
  ],
  templateUrl: './appointment-professional-agenda.html',
  styleUrl:    './appointment-professional-agenda.scss',
})
export class AppointmentProfessionalAgenda implements AfterViewInit, OnDestroy {
  private readonly appointmentSvc = inject(AppointmentService);
  private readonly router         = inject(Router);
  private readonly transloco      = inject(TranslocoService);

  /** Prefijo de claves i18n de esta página */
  private readonly i18n = 'appointment.agenda';

  private readonly notificaciones = inject(NotificationService);

  /** Acción esperando confirmación en el modal */
  readonly accionPendiente = signal<{
    cita: Appointment;
    accion: 'accept' | 'reject' | 'cancel' | 'complete';
  } | null>(null);
  readonly motivoRechazo = signal('');
  readonly errorAccion = signal<string | null>(null);

  // ── State ─────────────────────────────────────────────────
  readonly citas         = signal<Appointment[]>([]);
  readonly cargando      = signal(false);
  readonly procesando    = signal(false);
  readonly error         = signal<string | null>(null);
  readonly citaSeleccionada = signal<Appointment | null>(null);

  readonly pendientes = computed(
    () => this.citas().filter(c => c.status === 'PENDING').length
  );

  // ── schedule-x ────────────────────────────────────────────
  readonly eventsPlugin = createEventsServicePlugin();

  readonly calendarApp = createCalendar({
    views:       [createViewList(), createViewWeek(), createViewDay(), createViewMonthAgenda()],
    defaultView: createViewList().name,
    // schedule-x exige locale xx-YY; se fija al crear según el idioma persistido.
    // Nota: v4 no soporta cambiar locale en runtime (sin setter y el wrapper
    // de Angular renderiza una sola vez); el calendario sigue al idioma tras recargar.
    locale:      this.transloco.getActiveLang() === 'en' ? 'en-GB' : 'es-ES',
    // Sin esto translate() cae a las claves crudas en inglés ('Today', 'Week', ...)
    translations: sxTranslations,
    timezone:    'America/Costa_Rica',
    firstDayOfWeek: 1,
    isDark:      true,
    // Sin dayBoundaries: día completo 00:00–24:00, todas las horas visibles
    // (igual que la agenda admin).
    weekOptions:   {
      gridHeight: 600,
      nDays: 7,
      gridStep: 60,
      timeAxisFormatOptions: { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
    },
    plugins:     [this.eventsPlugin],
    calendars: {
      pending:   { colorName: 'pending',   lightColors: { main: '#C8FF17', container: '#1a2500', onContainer: '#C8FF17' }, darkColors: { main: '#C8FF17', container: '#1a2500', onContainer: '#C8FF17' } },
      accepted:  { colorName: 'accepted',  lightColors: { main: '#22C55E', container: '#052e16', onContainer: '#86efac' }, darkColors: { main: '#22C55E', container: '#052e16', onContainer: '#86efac' } },
      rejected:  { colorName: 'rejected',  lightColors: { main: '#EF4444', container: '#2d0a0a', onContainer: '#fca5a5' }, darkColors: { main: '#EF4444', container: '#2d0a0a', onContainer: '#fca5a5' } },
      cancelled: { colorName: 'cancelled', lightColors: { main: '#6B7280', container: '#1f2937', onContainer: '#9ca3af' }, darkColors: { main: '#6B7280', container: '#1f2937', onContainer: '#9ca3af' } },
      completed: { colorName: 'completed', lightColors: { main: '#00E5FF', container: '#002933', onContainer: '#7ef5ff' }, darkColors: { main: '#00E5FF', container: '#002933', onContainer: '#7ef5ff' } },
    },
    callbacks: {
      onEventClick: (calendarEvent) => {
        const cita = this.citas().find(c => String(c.id) === String(calendarEvent.id));
        if (cita) this.citaSeleccionada.set(cita);
      },
    },
  });

  // ── Lifecycle ─────────────────────────────────────────────
  ngAfterViewInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.citaSeleccionada.set(null);
  }

  // ── Data ──────────────────────────────────────────────────
  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.appointmentSvc
      .listarMiAgenda(1, 0)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ data }) => {
          this.citas.set(data);
          this.sincronizarCalendario(data);
        },
        error: err =>
          this.error.set(err.error?.message ?? this.transloco.translate(`${this.i18n}.error.loadFailed`)),
      });
  }

  private sincronizarCalendario(citas: Appointment[]): void {
    const events = citas
      .filter(c => c.appointmentDate && c.startTime != null)
      .map(c => {
        const statusId = STATUS_CALENDAR_ID[c.status] ?? 'pending';
        return {
          id:         String(c.id),
          title:      `${c.service?.name ?? 'Cita'} — ${c.user?.name ?? ''}`,
          start:      toZonedDateTime(new Date(c.appointmentDate), normalizeDecimalHours(c.startTime)),
          end:        toZonedDateTime(new Date(c.appointmentDate), effectiveEndHours(c)),
          calendarId: statusId,
          // Clase por estado: la vista Lista no pasa por nuestras plantillas,
          // así que el fondo por color entra vía CSS (.cita-<estado> en el SCSS).
          _options:   { additionalClasses: [`cita-${statusId}`] },
        };
      });

    this.eventsPlugin.set(events);
  }

  // ── Acciones ──────────────────────────────────────────────
  // ── Acciones (modal de confirmación cyberpunk) ────────────
  solicitarAccion(
    cita: Appointment,
    accion: 'accept' | 'reject' | 'cancel' | 'complete',
  ): void {
    this.errorAccion.set(null);
    this.motivoRechazo.set('');
    this.accionPendiente.set({ cita, accion });
  }

/** Color de la ACCIÓN (no del estado): verde aceptar, rojo rechazar/cancelar */
  accionColor(accion: 'accept' | 'reject' | 'cancel' | 'complete'): string {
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
          this.transloco.translate(`${this.i18n}.confirm.motivoRequired`),
        );
        return;
      }
    }

    this.procesando.set(true);
    this.errorAccion.set(null);

    const peticiones = {
      accept: this.appointmentSvc.aceptar(cita.id),
      reject: this.appointmentSvc.rechazar(cita.id, motivo),
      cancel: this.appointmentSvc.cancelar(cita.id),
      complete: this.appointmentSvc.completar(cita.id),
    } as const;

    peticiones[accion]
      .pipe(finalize(() => this.procesando.set(false)))
      .subscribe({
        next: () => {
          this.accionPendiente.set(null);
          this.cerrarModal(); // cierra también el detalle: era el bug de la pestaña pegada
          this.notificaciones.success(
            this.transloco.translate(`appointment.agenda.confirm.toast.${accion}`),
          );
          this.cargar();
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

  cerrarModal(): void {
    this.citaSeleccionada.set(null);
  }

  puedoCompletar(cita: Appointment): boolean {
    // Mismo instante que pinta el calendario (America/Costa_Rica); evita el
    // skew de zona horaria que introduce setHours() sobre la fecha UTC.
    const endEpochMs = toZonedDateTime(cita.appointmentDate, effectiveEndHours(cita))
      .epochMilliseconds;
    return Date.now() >= endEpochMs;
  }

  verDetalle(id: number): void {
    this.cerrarModal();
    void this.router.navigate(['/appointment', id]);
  }

  private readonly onError = (err: any): void => {
    alert(err.error?.message ?? this.transloco.translate(`${this.i18n}.error.generic`));
  };

  // ── UI helpers ────────────────────────────────────────────
  readonly getStatusColor = this.appointmentSvc.getStatusColor.bind(this.appointmentSvc);

  /** Convierte horas decimales (number|string del API) a string HH:mm para la UI */
  formatTime(decimalHours: number | string): string {
    const totalMinutes = decimalHoursToMinutes(normalizeDecimalHours(decimalHours));
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  /** Formatea la duración en horas decimales para mostrar: 3 -> "3 h", 1.5 -> "1.5 h" */
  formatDuration(decimalHours: number | string): string {
    return `${parseFloat(normalizeDecimalHours(decimalHours).toFixed(2))} h`;
  }
}