import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  OnInit,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import { Appointment } from '../../../core/models/appointment.model';
import { CrearResenaPayload, Review } from '../../../core/models/review.model';
import { AuthService } from '../../../core/services/auth.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ReviewService } from '../../../core/services/review.service';

// ── Time helper ──────────────────────────────────────────────
// Prisma serializes Decimal fields as JSON strings ("9", "14.50"):
// always normalize before arithmetic to avoid concatenation.
function normHours(value: number | string | null | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

@Component({
  selector: 'app-appointment-detail-user',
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
  templateUrl: './appointment-detail-user.html',
  styleUrl: './appointment-detail-user.scss',
})
export class AppointmentDetailUser implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly reviewService = inject(ReviewService);
  private readonly transloco = inject(TranslocoService);
  private readonly notificaciones = inject(NotificationService);

  appointment = signal<Appointment | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  /** El usuario actual es el cliente de la cita (o ADMIN) */
  readonly autorizado = signal(true);

  // ── Cancel action (only transition the API grants the client) ──
  readonly citaACancelar = signal<Appointment | null>(null);
  readonly procesando = signal(false);
  readonly errorAccion = signal<string | null>(null);

  // ── Review form (COMPLETED appointments without a review yet) ──
  readonly ratingSeleccionado = signal(0);
  readonly comentarioResena = signal('');
  readonly enviandoResena = signal(false);
  readonly errorResena = signal<string | null>(null);
  readonly valoresRating = [1, 2, 3, 4, 5] as const;

  /** La cita ya tiene reseña del cliente (relación 1:1) */
  readonly tieneResena = computed(
    () => (this.appointment()?.reviews?.length ?? 0) > 0,
  );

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

        if (!data) {
          this.error.set(
            this.transloco.translate('appointment.detail.error.loadFailed'),
          );
          this.loading.set(false);
          return;
        }

        // ── OWNER CHECK (roleGuard solo valida el rol) ──────────
        // Solo el cliente de la cita o un ADMIN pueden verla;
        // cualquier otro caso redirige a su historial sin mostrar datos.
        const usuarioActual = this.auth.usuario();
        const esPropietario = data.idUser === usuarioActual?.id;

        if (!esPropietario && !this.auth.isAdmin()) {
          this.autorizado.set(false);
          this.loading.set(false);
          this.notificaciones.warning(
            this.transloco.translate('appointment.detailUser.notOwner'),
          );
          void this.router.navigate(['/appointment/history']);
          return;
        }

        this.autorizado.set(true);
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

  /** El API permite CANCELLED desde PENDING y ACCEPTED */
  puedeCancelar(app: Appointment): boolean {
    return app.status === 'PENDING' || app.status === 'ACCEPTED';
  }

  formatTime(time: number | string | null | undefined): string {
    const value = normHours(time);
    const h = Math.floor(value) % 24;
    const m = Math.round((value - Math.floor(value)) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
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

  // ── Cancel flow (confirm modal + toast, same as appointment-detail) ──
  solicitarCancelacion(cita: Appointment): void {
    this.errorAccion.set(null);
    this.citaACancelar.set(cita);
  }

  cerrarModalCancel(): void {
    if (this.procesando()) return;
    this.citaACancelar.set(null);
  }

  confirmarCancelacion(): void {
    const cita = this.citaACancelar();
    if (!cita || this.procesando()) return;

    this.procesando.set(true);
    this.errorAccion.set(null);

    this.appointmentService
      .cancelar(cita.id)
      .pipe(finalize(() => this.procesando.set(false)))
      .subscribe({
        next: () => {
          this.citaACancelar.set(null);
          this.notificaciones.success(
            this.transloco.translate('appointment.agenda.confirm.toast.cancel'),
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

  // ── Review (create when COMPLETED and none exists) ────────────
  obtenerResena(app: Appointment): Review | null {
    return app.reviews?.[0] ?? null;
  }

  /** Array de 5 posiciones para pintar las estrellas (true = llena) */
  stars(rating: number): boolean[] {
    const r = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
    return Array.from({ length: 5 }, (_, i) => i < r);
  }

  setRating(n: number): void {
    this.ratingSeleccionado.set(n);
  }

  enviarResena(app: Appointment): void {
    const rating = this.ratingSeleccionado();
    if (this.enviandoResena()) return;

    if (rating < 1) {
      this.errorResena.set(
        this.transloco.translate('appointment.detailUser.review.ratingRequired'),
      );
      return;
    }

    this.enviandoResena.set(true);
    this.errorResena.set(null);

    const payload: CrearResenaPayload = {
      idAppointment: app.id,
      rating,
      comment: this.comentarioResena().trim() || undefined,
    };

    this.reviewService
      .crear(payload)
      .pipe(finalize(() => this.enviandoResena.set(false)))
      .subscribe({
        next: ({ data }) => {
          this.notificaciones.success(
            this.transloco.translate('appointment.detailUser.review.toastOk'),
          );
          // Update local state so the form flips to the read-only card.
          this.appointment.update(actual =>
            actual ? { ...actual, reviews: [data] } : actual,
          );
          this.ratingSeleccionado.set(0);
          this.comentarioResena.set('');
        },
        error: err => {
          const msg =
            err.error?.message ??
            this.transloco.translate(
              'appointment.detailUser.review.errorSend',
            );
          this.errorResena.set(msg);
          this.notificaciones.error(msg);
        },
      });
  }
}
