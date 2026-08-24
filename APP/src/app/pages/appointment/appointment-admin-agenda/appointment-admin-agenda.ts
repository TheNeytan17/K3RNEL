import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { NotificationService } from '../../../core/services/notification.service';
import { finalize } from 'rxjs';

import { CalendarComponent } from '@schedule-x/angular';
import {
  createCalendar,
  createViewDay,
  createViewMonthAgenda,
  createViewMonthGrid,
  createViewWeek,
} from '@schedule-x/calendar';
import { createEventsServicePlugin } from '@schedule-x/events-service';
import { translations as sxTranslations } from '@schedule-x/translations';

import { AppointmentService } from '../../../core/services/appointment.service';
import { Appointment } from '../../../core/models/appointment.model';

// ── Helpers Temporal (mismos que appointment-professional-agenda) ──
// El API serializa los campos Decimal de Prisma como STRINGS ("9", "14.50"):
// normalizar SIEMPRE antes de operar para no concatenar por accidente.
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
 * @param date  - appointmentDate (Date de JS o ISO string)
 * @param decimalHours - hora en horas decimales YA NORMALIZADAS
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

/**
 * Hora de fin efectiva de la cita en horas decimales normalizadas.
 * Prefiere el endTime propio de la cita; si no viene, cae a inicio + duración
 * estimada del servicio (ambos en HORAS según prisma/schema.prisma).
 */
function effectiveEndHours(cita: Appointment): number {
  const startHours = normalizeDecimalHours(cita.startTime);

  return cita.endTime != null && cita.endTime !== ''
    ? normalizeDecimalHours(cita.endTime)
    : startHours + normalizeDecimalHours(cita.service?.estimatedDuration ?? 1);
}

/** Hora de pared 'YYYY-MM-DD HH:mm' (ya es hora CR: schedule-x la coloca sin convertir) */
function toWallClock(date: Date | string, decimalHours: number): string {
	const civilDate = toPlainDateFromApiValue(date);
	const totalMinutes = decimalHoursToMinutes(decimalHours);
	const { hour, minute, dayOffset } = minutesToHHMM(totalMinutes);
	const targetDate = civilDate.add({ days: dayOffset });

	const pad = (n: number) => String(n).padStart(2, '0');
	return (
		`${targetDate.year}-${pad(targetDate.month)}-${pad(targetDate.day)} ` +
		`${pad(hour)}:${pad(minute)}`
	);
}

const STATUS_CALENDAR_ID: Record<string, string> = {
  PENDING: 'pending', ACCEPTED: 'accepted', REJECTED: 'rejected',
  CANCELLED: 'cancelled', COMPLETED: 'completed',
};

// ─────────────────────────────────────────────────────────────

@Component({
  selector: 'app-appointment-admin-agenda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FormsModule,
    MatIconModule,
    ReactiveFormsModule,
    TranslocoModule,
    CalendarComponent,
  ],
  templateUrl: './appointment-admin-agenda.html',
  styleUrl:    './appointment-admin-agenda.scss',
})
export class AppointmentAdminAgenda implements AfterViewInit, OnDestroy {
  private readonly appointmentSvc = inject(AppointmentService);
  private readonly router         = inject(Router);
  private readonly transloco      = inject(TranslocoService);

  /** Prefijo de claves i18n de esta página */
  private readonly i18n = 'appointment.adminAgenda';
  /** Claves compartidas con la agenda profesional (acciones genéricas) */
  private readonly i18nAcciones = 'appointment.agenda';

  private readonly notificaciones = inject(NotificationService);

  /** Acción esperando confirmación en el modal */
  readonly accionPendiente = signal<{
    cita: Appointment;
    accion: 'accept' | 'reject' | 'cancel' | 'complete';
  } | null>(null);
  readonly motivoRechazo = signal('');
  readonly errorAccion = signal<string | null>(null);

  // ── State ─────────────────────────────────────────────────
  readonly citas    = signal<Appointment[]>([]);
  readonly cargando = signal(false);
  readonly procesando = signal(false);
  readonly error    = signal<string | null>(null);
  readonly citaSeleccionada = signal<Appointment | null>(null);

  // Filtros reactivos (client-side)
  readonly filtroEstado       = new FormControl<string>('');
  readonly filtroProfesional  = new FormControl<string>('');
  readonly filtroDesde        = new FormControl<string>('');
  readonly filtroHasta        = new FormControl<string>('');

  // Los .value de FormControl NO son signals: sin este pujo el computed
  // citasFiltradas se cachea con la primera evaluación y nunca recalcula.
  private readonly estadoSig     = toSignal(this.filtroEstado.valueChanges,      { initialValue: '' });
  private readonly profesionalSig = toSignal(this.filtroProfesional.valueChanges, { initialValue: '' });
  private readonly desdeSig      = toSignal(this.filtroDesde.valueChanges,       { initialValue: '' });
  private readonly hastaSig      = toSignal(this.filtroHasta.valueChanges,       { initialValue: '' });

  /** Profesionales únicos presentes en las citas cargadas (para el <select>) */
  readonly profesionales = computed(() => {
    const mapa = new Map<number, { value: string; name: string }>();

    for (const c of this.citas()) {
      const prof = c.professional;
      if (prof?.id != null && prof.user?.name && !mapa.has(prof.id)) {
        mapa.set(prof.id, { value: String(prof.id), name: prof.user.name });
      }
    }

    return [...mapa.values()].sort((a, b) => a.name.localeCompare(b.name));
  });

  readonly citasFiltradas = computed(() => {
    let lista       = this.citas();
    const estado    = this.estadoSig();
    const profesional = this.profesionalSig();
    const desde     = this.desdeSig();
    const hasta     = this.hastaSig();

    if (estado) lista = lista.filter(c => c.status === estado);
    if (profesional) lista = lista.filter(c => String(c.idProfessional) === profesional);
    if (desde)  lista = lista.filter(c =>
      new Date(c.appointmentDate) >= new Date(desde)
    );
    if (hasta)  lista = lista.filter(c =>
      new Date(c.appointmentDate) <= new Date(hasta + 'T23:59:59')
    );

    return lista;
  });

  readonly total = computed(() => this.citas().length);

  // ── schedule-x ────────────────────────────────────────────
  readonly eventsPlugin = createEventsServicePlugin();

  readonly calendarApp = createCalendar({
    views: [
      createViewWeek(),
      createViewDay(),
      createViewMonthGrid(),
      createViewMonthAgenda(),
    ],
    defaultView:    createViewWeek().name,
    // schedule-x exige locale xx-YY; se fija al crear según el idioma persistido.
    // v4 no soporta cambiar locale en runtime: sigue al idioma tras recargar.
    locale:         this.transloco.getActiveLang() === 'en' ? 'en-GB' : 'es-ES',
    // Sin esto translate() cae a las claves crudas en inglés ('Today', ...)
    translations:   sxTranslations,
    timezone:       'America/Costa_Rica',
    firstDayOfWeek: 1,
    isDark:         true,
    // Sin dayBoundaries: día completo 00:00–24:00, todas las horas visibles
    // (con scroll interno). gridHeight alto para que cada hora sea legible.
    weekOptions:    { gridHeight: 600, nDays: 7, gridStep: 60 },
    plugins:        [this.eventsPlugin],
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

    // Actualizar calendario cuando cambian los filtros
    this.filtroEstado.valueChanges.subscribe(() => this.actualizarCalendario());
    this.filtroProfesional.valueChanges.subscribe(() => this.actualizarCalendario());
    this.filtroDesde.valueChanges.subscribe(() => this.actualizarCalendario());
    this.filtroHasta.valueChanges.subscribe(() => this.actualizarCalendario());
  }

  ngOnDestroy(): void {
    this.citaSeleccionada.set(null);
  }

  // ── Data ──────────────────────────────────────────────────
  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.appointmentSvc
      .listar(1, 500)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ data }) => {
          this.citas.set(data);
          this.actualizarCalendario();
        },
        error: err =>
          this.error.set(err.error?.message ?? this.transloco.translate(`${this.i18n}.error.loadFailed`)),
      });
  }

  private actualizarCalendario(): void {
    const events = this.citasFiltradas()
      .filter(c => c.appointmentDate && c.startTime != null)
      .map(c => {
        const statusId = STATUS_CALENDAR_ID[c.status] ?? 'pending';
        return {
          id:         String(c.id),
          title:      `${c.service?.name ?? 'Cita'} · ${c.professional?.user?.name ?? ''}`,
          start:      toZonedDateTime(new Date(c.appointmentDate), normalizeDecimalHours(c.startTime)),
          end:        toZonedDateTime(new Date(c.appointmentDate), effectiveEndHours(c)),
          calendarId: statusId,
          // Fondo por estado vía CSS (.cita-<estado>); la vista month-grid
          // y las filas internas no pasan por las plantillas custom.
          _options:   { additionalClasses: [`cita-${statusId}`] },
        };
      });


      // Diagnóstico: activar en consola con
      // localStorage.setItem('k3rnel-debug-cal','1') y recargar
      if (typeof localStorage !== 'undefined' && localStorage.getItem('k3rnel-debug-cal')) {
        // eslint-disable-next-line no-console
        console.table(events.map(e => ({
          id: e.id,
          inicio: e.start.toString(),
          fin: e.end.toString(),
        })));
      }

    this.eventsPlugin.set(events);
  }

  limpiarFiltros(): void {
    this.filtroEstado.setValue('');
    this.filtroProfesional.setValue('');
    this.filtroDesde.setValue('');
    this.filtroHasta.setValue('');
  }

  cerrarModal(): void {
    this.citaSeleccionada.set(null);
  }

  // ── Acciones de estado (igual que la agenda profesional) ──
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
          this.transloco.translate('appointment.agenda.confirm.motivoRequired'),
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

  puedoCompletar(cita: Appointment): boolean {
    const endEpochMs = toZonedDateTime(cita.appointmentDate, effectiveEndHours(cita))
      .epochMilliseconds;
    return Date.now() >= endEpochMs;
  }

  verDetalle(id: number): void {
    this.cerrarModal();
    void this.router.navigate(['/appointment', id]);
  }

  // ── UI helpers ────────────────────────────────────────────
  readonly getStatusColor = this.appointmentSvc.getStatusColor.bind(this.appointmentSvc);

  /** Convierte horas decimales (number|string del API) a string HH:mm */
  formatTime(decimalHours: number | string): string {
    const totalMinutes = decimalHoursToMinutes(normalizeDecimalHours(decimalHours));
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  /** Formatea la duración en horas decimales: 3 -> "3 h", 1.5 -> "1.5 h" */
  formatDuration(decimalHours: number | string): string {
    return `${parseFloat(normalizeDecimalHours(decimalHours).toFixed(2))} h`;
  }
}
