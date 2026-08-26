import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import { ReviewService } from '../../../core/services/review.service';
import {
  AppointmentService,
} from '../../../core/services/appointment.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Appointment } from '../../../core/models/appointment.model';
import { AppointmentStatus } from '../../../core/models/appointmentStatus.model';

// ── Design tokens K3RNEL ─────────────────────────────────────
const STATUS_COLOR: Record<AppointmentStatus, string> = {
  PENDING:   '#C8FF17',
  ACCEPTED:  '#22C55E',
  COMPLETED: '#00E5FF',
  CANCELLED: '#6B7280',
  REJECTED:  '#EF4444',
};

/** Horas decimales del API (number|string) -> número normalizado */
function normHours(v: number | string | null | undefined): number {
  const p = Number(v);
  return Number.isFinite(p) ? p : 0;
}

/** Instante real de la cita: fecha + hora decimal, en milisegundos */
function citaMs(c: Appointment): number {
  const raw = c.appointmentDate?.toString() ?? '';
  if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) return NaN;
  return Date.parse(raw.slice(0, 10)) + normHours(c.startTime) * 3_600_000;
}

@Component({
  selector: 'app-client-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DatePipe, MatIconModule, TranslocoModule],
  templateUrl: './appointment-client-history.html',
  styleUrl: './appointment-client-history.scss',
})
export class ClientHistoryComponent {
  private readonly appointmentSvc = inject(AppointmentService);
  private readonly reviewSvc = inject(ReviewService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  private readonly notificaciones = inject(NotificationService);

  private readonly i18n = 'appointment.clientHistory';

  /** Cita esperando confirmación de cancelación (modal) */
  readonly citaACancelar = signal<Appointment | null>(null);
  readonly procesando = signal(false);
  readonly errorModal = signal<string | null>(null);

  /** Reseña en progreso (modal) */
  readonly resenaAbierta = signal<Appointment | null>(null);
  readonly ratingSeleccionado = signal(0);
  readonly comentarioResena = signal('');
  readonly enviandoResena = signal(false);
  readonly errorResena = signal<string | null>(null);

  // ── Estado ─────────────────────────────────────────────────
  readonly citas = signal<Appointment[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly busqueda = signal('');
  readonly paginaActual = signal(1);
  readonly limite = 8;

  readonly total = signal(0);

  // ── Orden cronológico ascendente + búsqueda ───────────────
  readonly ordenadas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const lista = this.citas()
      .map(c => ({ c, ms: citaMs(c) }))
      .sort((a, b) => (a.ms || Infinity) - (b.ms || Infinity))
      .map(x => x.c);

    if (!q) return lista;

    return lista.filter(c =>
      (c.service?.name ?? '').toLowerCase().includes(q) ||
      (c.professional?.user?.name ?? '').toLowerCase().includes(q) ||
      c.status.toLowerCase().includes(q),
    );
  });

  // ── Paginación client-side ─────────────────────────────────
  readonly paginas = computed(() =>
    Math.max(1, Math.ceil(this.ordenadas().length / this.limite)),
  );

  readonly paginaSegura = computed(() =>
    Math.min(this.paginaActual(), this.paginas()),
  );

  readonly paginasArray = computed(() =>
    Array.from({ length: this.paginas() }, (_, i) => i + 1),
  );

  readonly filas = computed(() => {
    const fin = this.paginaSegura() * this.limite;
    return this.ordenadas().slice(fin - this.limite, fin);
  });

  // ── Próxima cita (PENDING o ACCEPTED a futuro) ─────────────
  readonly proxima = computed(() => {
    const ahora = Date.now();
    const futuras = this.citas()
      .map(c => ({ c, ms: citaMs(c) }))
      .filter(x =>
        (x.c.status === 'PENDING' || x.c.status === 'ACCEPTED') &&
        Number.isFinite(x.ms) &&
        x.ms > ahora - 45 * 60_000, // tolerancia si está en curso
      )
      .sort((a, b) => a.ms - b.ms);

    return futuras[0] ?? null;
  });

  /** Etiqueta de cuenta regresiva para la próxima cita */
  readonly proximaCuando = computed(() => {
    const p = this.proxima();
    if (!p) return null;

    const diffMs = p.ms - Date.now();
    if (diffMs <= 0) return this.transloco.translate(`${this.i18n}.next.now`);

    const dias = Math.ceil(diffMs / 86_400_000);
    if (dias <= 0) return this.transloco.translate(`${this.i18n}.next.today`);
    if (dias === 1) return this.transloco.translate(`${this.i18n}.next.tomorrow`);

    return this.transloco.translate(`${this.i18n}.next.inDays`) + ` ${dias} d`;
  });

  statusColor(status: AppointmentStatus): string {
    return STATUS_COLOR[status] ?? '#97A0AA';
  }

  /** El API envía horas como string (Prisma Decimal) o number */
  formatTime(time: number | string): string {
    const value = normHours(time);
    const h = Math.floor(value) % 24;
    const m = Math.round((value - Math.floor(value)) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  // ── Reseñas ───────────────────────────────────────────────
  abrirResena(cita: Appointment): void {
    if (cita.status !== 'COMPLETED' || cita.reviews?.length) return;
    this.ratingSeleccionado.set(0);
    this.comentarioResena.set('');
    this.errorResena.set(null);
    this.resenaAbierta.set(cita);
  }

  cerrarResena(): void {
    if (this.enviandoResena()) return;
    this.resenaAbierta.set(null);
  }

  /** Array de 5 posiciones para pintar estrellas (true = llena) */
  stars(rating: number): boolean[] {
    const r = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
    return Array.from({ length: 5 }, (_, i) => i < r);
  }

  setRating(n: number): void {
    this.ratingSeleccionado.set(n);
  }

  enviarResena(): void {
    const cita = this.resenaAbierta();
    const rating = this.ratingSeleccionado();
    if (!cita || rating < 1 || this.enviandoResena()) return;

    this.enviandoResena.set(true);
    this.errorResena.set(null);

    this.reviewSvc
      .crear({
        idAppointment: cita.id,
        rating,
        comment: this.comentarioResena().trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.enviandoResena.set(false);
          this.resenaAbierta.set(null);
          this.notificaciones.success(
            this.transloco.translate(`${this.i18n}.review.toastOk`),
          );
          this.cargar(); // recarga incluyendo la reseña nueva
        },
        error: err => {
          this.enviandoResena.set(false);
          const msg =
            err.error?.message ??
            this.transloco.translate(`${this.i18n}.review.errorSend`);
          this.errorResena.set(msg);
          this.notificaciones.error(msg);
        },
      });
  }

  constructor() {
    this.cargar();
  }

  // ── Carga (una sola vez: historial completo del usuario) ──
  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.appointmentSvc
      .listarMiAgenda(1, 100)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ data }) => this.citas.set(data ?? []),
        error: err =>
          this.error.set(err.error?.message ?? this.transloco.translate(`${this.i18n}.error.load`)),
      });
  }

  irANuevaCita(): void {
    void this.router.navigate(['/appointment/create']);
  }

  buscar(valor: string): void {
    this.busqueda.set(valor);
    this.paginaActual.set(1);
  }

  verDetalle(id: number): void {
    // Client-facing detail (owner-checked); /appointment/:id is ADMIN/PROFESSIONAL only.
    void this.router.navigate(['/appointment/my', id]);
  }

  abrirModalCancel(cita: Appointment): void {
    if (cita.status !== 'PENDING') return;
    this.errorModal.set(null);
    this.citaACancelar.set(cita);
  }

  cerrarModalCancel(): void {
    if (this.procesando()) return;
    this.citaACancelar.set(null);
  }

  confirmarCancelar(): void {
    const cita = this.citaACancelar();
    if (!cita || this.procesando()) return;

    this.procesando.set(true);
    this.errorModal.set(null);

    this.appointmentSvc.cancelar(cita.id).subscribe({
      next: () => {
        this.procesando.set(false);
        this.citaACancelar.set(null);
        this.notificaciones.success(
          this.transloco.translate(`${this.i18n}.toast.cancelOk`),
        );
        this.cargar();
      },
      error: err => {
        this.procesando.set(false);
        const msg =
          err.error?.message ??
          this.transloco.translate(`${this.i18n}.error.generic`);
        this.errorModal.set(msg);
        this.notificaciones.error(msg);
      },
    });
  }
}
